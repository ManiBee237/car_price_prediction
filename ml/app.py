from __future__ import annotations
import io, json, os
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LinearRegression
import joblib

app = FastAPI(title="Car Price ML")

# ── Paths ─────────────────────────────────────────────────────────────────────
def to_path(p: Any) -> Path:
    if isinstance(p, Path): return p
    if p is None: raise ValueError("to_path got None")
    return Path(str(p))

ART_DIR       = to_path(os.getenv("ART_DIR", "artifacts"))
MODEL_PATH    = to_path(os.getenv("MODEL_PATH", ART_DIR / "model.pkl"))
META_PATH     = to_path(os.getenv("META_PATH", ART_DIR / "meta.json"))
LAST_CSV_PATH = to_path(os.getenv("LAST_CSV_PATH", ART_DIR / "last_train.csv"))
ART_DIR.mkdir(parents=True, exist_ok=True)

# ── Expected columns ──────────────────────────────────────────────────────────
CAT_COLS = ["brand", "model", "fuel", "transmission", "condition"]
NUM_COLS = ["year", "engine_size", "kms_driven"]
TARGET   = "price"

# ── Helpers ───────────────────────────────────────────────────────────────────
def _safe_float(series: pd.Series) -> pd.Series:
    return pd.to_numeric(series, errors="coerce")

# map many possible header names → canonical names
ALIASES: Dict[str, List[str]] = {
    "brand":       ["brand", "make", "manufacturer", "company"],
    "model":       ["model", "model_name", "variant", "trim"],
    "fuel":        ["fuel", "fuel_type", "fueltype"],
    "transmission":["transmission", "gearbox", "transmission_type"],
    "condition":   ["condition", "state", "status", "used_new", "owner_type"],
    "year":        ["year", "manufacture_year", "reg_year", "model_year"],
    "engine_size": ["engine_size", "engine", "engine_cc", "engine_l", "engine_size_l", "displacement"],
    "kms_driven":  ["kms_driven", "kms", "kilometers", "mileage", "odometer", "km_driven"],
    "price":       ["price", "selling_price", "target", "sale_price", "amount"],
}

def resolve_schema(df: pd.DataFrame) -> Dict[str, Optional[str]]:
    low = {c.lower().strip(): c for c in df.columns}
    schema: Dict[str, Optional[str]] = {k: None for k in [*CAT_COLS, *NUM_COLS, TARGET]}
    for canonical, names in ALIASES.items():
        for n in names:
            if n in low:
                schema[canonical] = low[n]
                break
    return schema

def build_meta(df: pd.DataFrame) -> Dict[str, Any]:
    sch = resolve_schema(df)

    def rng(colname, default_min, default_max):
        if not colname or colname not in df.columns: return [default_min, default_max]
        s = _safe_float(df[colname]); 
        if s.notna().sum() == 0: return [default_min, default_max]
        return [float(s.min()), float(s.max())]

    brands = sorted(df[sch["brand"]].dropna().astype(str).str.strip().unique().tolist()) if sch["brand"] else []
    fuel_types = sorted(df[sch["fuel"]].dropna().astype(str).str.strip().unique().tolist()) if sch["fuel"] else []
    transmissions = sorted(df[sch["transmission"]].dropna().astype(str).str.strip().unique().tolist()) if sch["transmission"] else []
    conditions = sorted(df[sch["condition"]].dropna().astype(str).str.strip().unique().tolist()) if sch["condition"] else []

    models_by_brand: Dict[str, List[str]] = {}
    if sch["brand"] and sch["model"]:
        tmp = df[[sch["brand"], sch["model"]]].dropna()
        tmp[sch["brand"]] = tmp[sch["brand"]].astype(str).str.strip()
        tmp[sch["model"]] = tmp[sch["model"]].astype(str).str.strip()
        for b, g in tmp.groupby(sch["brand"]):
            models_by_brand[str(b)] = sorted(g[sch["model"]].unique().tolist())

    return {
        "brands": brands,
        "fuel_types": fuel_types,
        "transmissions": transmissions,
        "conditions": conditions,
        "models_by_brand": models_by_brand,
        "ranges": {
            "year":        rng(sch["year"],        2000,   2025),
            "engine_size": rng(sch["engine_size"], 0.8,    6.0),
            "mileage":     rng(sch["kms_driven"],  0.0, 300000.0),
            "price":       rng(sch["price"],       0.0, 9999999.0),
        },
        "schema": sch
    }

def save_meta(meta: Dict[str, Any]) -> None:
    META_PATH.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

def load_meta() -> Dict[str, Any]:
    if META_PATH.exists():
        return json.loads(META_PATH.read_text(encoding="utf-8"))
    # default empty
    return {
        "brands": [], "fuel_types": [], "transmissions": [], "conditions": [],
        "models_by_brand": {},
        "ranges": {"year": [2000, 2025], "engine_size": [0.8, 6], "mileage": [0, 300000], "price": [0, 9999999]},
        "schema": {k: k for k in [*CAT_COLS, *NUM_COLS, TARGET]}
    }

def train_model(df: pd.DataFrame, meta: Dict[str, Any]):
    sch = meta["schema"]
    # rename whatever we found to canonical names
    rename_map = {sch[k]: k for k in sch if sch[k]}
    df2 = df.rename(columns=rename_map).copy()

    # ensure required numeric + target exist
    required_num = [c for c in NUM_COLS if c in df2.columns]
    missing_num = [c for c in NUM_COLS if c not in df2.columns]
    if missing_num:
        raise HTTPException(status_code=400, detail=f"Missing required numeric columns in CSV: {missing_num}")
    if TARGET not in df2.columns:
        raise HTTPException(status_code=400, detail=f"Missing required target column in CSV: '{TARGET}'")

    # coerce numerics
    for c in NUM_COLS + [TARGET]:
        df2[c] = _safe_float(df2[c])
    df2 = df2.dropna(subset=[*NUM_COLS, TARGET])

    # ensure all categorical cols exist (fill Unknown if missing)
    for c in CAT_COLS:
        if c not in df2.columns:
            df2[c] = "Unknown"
        else:
            df2[c] = df2[c].astype(str).fillna("Unknown").str.strip().replace({"": "Unknown"})

    X = df2[CAT_COLS + NUM_COLS]
    y = df2[TARGET].astype(float)

    pre = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore"), CAT_COLS),
        ("num", "passthrough", NUM_COLS),
    ])
    pipe = Pipeline([("pre", pre), ("reg", LinearRegression())])
    pipe.fit(X, y)
    joblib.dump(pipe, MODEL_PATH)
    return {"rows": int(len(df2)), "features": list(X.columns)}

def try_load_model():
    return joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None

# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/")
def root(): return {"ok": True, "service": "car-price-ml"}

@app.get("/meta")
def get_meta():
    if META_PATH.exists():
        return load_meta()
    if LAST_CSV_PATH.exists():
        df = pd.read_csv(LAST_CSV_PATH)
        meta = build_meta(df); save_meta(meta)
        return meta
    return load_meta()

class PredictIn(BaseModel):
    brand: Optional[str] = None
    model: Optional[str] = None
    fuel: Optional[str] = None
    fuel_type: Optional[str] = None
    transmission: Optional[str] = None
    condition: Optional[str] = None
    year: Optional[float] = None
    engine_size: Optional[float] = None
    kms: Optional[float] = None
    mileage: Optional[float] = None

@app.post("/train")
async def train(file: UploadFile = File(...)):
    if not file:
        raise HTTPException(status_code=400, detail="CSV file is required (field name 'file').")
    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"CSV parse failed: {e}")

    LAST_CSV_PATH.write_bytes(content)
    meta = build_meta(df); save_meta(meta)
    stats = train_model(df, meta)

    return {
        "ok": True,
        "meta_counts": {
            "brands": len(meta["brands"]),
            "fuel_types": len(meta["fuel_types"]),
            "transmissions": len(meta["transmissions"]),
            "conditions": len(meta["conditions"]),
            "models_by_brand": len(meta["models_by_brand"]),
        },
        "train_stats": stats
    }

@app.post("/predict")
def predict(inp: PredictIn):
    model = try_load_model()
    if model is None:
        raise HTTPException(status_code=400, detail="Model not trained yet. Upload a CSV to /train first.")

    fuel = inp.fuel if inp.fuel is not None else inp.fuel_type
    kms  = inp.kms  if inp.kms  is not None else inp.mileage

    X = pd.DataFrame([{
        "brand": inp.brand or "Unknown",
        "model": inp.model or "Unknown",
        "fuel": fuel or "Unknown",
        "transmission": inp.transmission or "Unknown",
        "condition": inp.condition or "Unknown",
        "year": inp.year,
        "engine_size": inp.engine_size,
        "kms_driven": kms,
    }])

    missing = [k for k in ["year", "engine_size", "kms_driven"] if pd.isna(X.iloc[0][k])]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing/invalid numeric fields: {missing}")

    try:
        pred = float(model.predict(X)[0])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Prediction failed: {e}")

    return {"ok": True, "predicted_price": round(pred, 2)}
