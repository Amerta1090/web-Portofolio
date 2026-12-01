#!/usr/bin/env python3
"""MOTION-27 (M27.1) — build the three flagship exhibits' data from the owner's
own artefacts. Nothing in `data/exhibits/` is typed by hand: re-run this script.

The three sources live outside this repository, so each run records the path and
SHA-256 of every file it read in the output's `sources` block. The committed JSON
is what ships; `validate-data` checks the block is present and that every
`drawn` claim still matches the arrays next to it.

Usage (any interpreter with the packages below):

    uv pip install --python <python> statsmodels prophet rank-bm25 pandas numpy
    python scripts/build-exhibits.py \
        --red-devil  "$HOME/Downloads/Archives/Packaged Folders/Red-Devil-Dynamics--main" \
        --ijo        "$HOME/IHSGIjoPlis" \
        --tafsir     "$HOME/Downloads/Archives/Packaged Folders/kathir" \
        --out        data/exhibits

What each exhibit runs, and from which file:

  Red Devil  app/models/poisson_model.pkl  (statsmodels Poisson GLM, 6 params)
             app/config.py                 (interval step 5 min, max minute 90)
             app/services/prediction.py    (the two-interval survival rule)
  IJO PLIS   media/models/ihsg_prophet_model.joblib
             media/models/usdidr_prophet_model.joblib
             apps/predictor/services.py    (make_future_dataframe(90) -> tail(90))
  Tafsir     data/clean_dataset.csv        (1,896 passages, "text" column)
             data/dense_embeddings.npy      (measured shape, for the caption)
             data/embedding_index.csv       (rows must equal passages)

The defects this data closes are stated where they are measured, not here:
trading days only (IJO), gaps by a series-relative rule (IJO), and the dense
retrieval half not run (Tafsir). `src/lib/exhibits/*.ts` draws them and
`src/lib/exhibits/*.test.ts` recomputes every caption from these arrays.
"""

import argparse
import hashlib
import json
import os
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def record(path: Path, root: Path, note: str) -> dict:
    if not path.exists():
        raise SystemExit(f"missing source file: {path}")
    return {
        "path": str(path.relative_to(root)),
        "sha256": sha256(path),
        "note": note,
    }


def write(out_dir: Path, name: str, payload: dict) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    target = out_dir / name
    target.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"  wrote {target} ({target.stat().st_size:,} bytes)")


# ── Red Devil Dynamics ─────────────────────────────────────────────────────────


def build_red_devil(root: Path) -> dict:
    import joblib

    model_path = root / "app" / "models" / "poisson_model.pkl"
    config_path = root / "app" / "config.py"
    service_path = root / "app" / "services" / "prediction.py"
    for path in (model_path, config_path, service_path):
        if not path.exists():
            raise SystemExit(f"missing Red Devil artefact: {path}")

    config = config_path.read_text()
    step = int(re.search(r"SIMULATION_INTERVAL_STEP\s*=\s*(\d+)", config).group(1))
    max_minute = int(re.search(r"MAX_PREDICTION_MINUTE\s*=\s*(\d+)", config).group(1))

    result = joblib.load(model_path)
    params = {name: float(value) for name, value in result.params.items()}
    pvalues = {name: float(value) for name, value in result.pvalues.items()}
    names = list(result.model.exog_names)

    def coef(name: str) -> float:
        return params[name]

    payload = {
        "exhibit": "red-devil",
        "sources": [
            record(model_path, root, "statsmodels Poisson GLM, fitted; params + p-values"),
            record(config_path, root, "interval step and last predictable minute"),
            record(service_path, root, "the two-interval survival rule this page re-runs"),
        ],
        "model": {
            "family": type(result.model.family).__name__.lower(),
            "response": result.model.endog_names,
            "observations": int(result.nobs),
            "interval_minutes": step,
            "max_minute": max_minute,
            "terms": names,
            "coefficients": {
                "const": coef("const"),
                "minute": coef("minute_interval"),
                "side": coef("mu_side_in_match"),
                "shots": coef("cumulative_shots"),
                "xg": coef("cumulative_xG"),
                "fastBreak": coef("cumulative_fast_break"),
            },
            "pValues": {
                "const": pvalues["const"],
                "minute": pvalues["minute_interval"],
                "side": pvalues["mu_side_in_match"],
                "shots": pvalues["cumulative_shots"],
                "xg": pvalues["cumulative_xG"],
                "fastBreak": pvalues["cumulative_fast_break"],
            },
        },
        "defaults": {"minute": 75, "shots": 12, "xg": 1.45, "side": 1},
    }
    print(
        "  red-devil:",
        payload["model"]["observations"],
        "intervals,",
        f"ground p={payload['model']['pValues']['side']:.4f}",
    )
    return payload


# ── IJO PLIS ───────────────────────────────────────────────────────────────────


def build_ijo(root: Path) -> dict:
    import joblib

    models_dir = root / "media" / "models"
    service_path = root / "apps" / "predictor" / "services.py"
    if not service_path.exists():
        raise SystemExit(f"missing IJO service: {service_path}")
    # The service is the contract: make_future_dataframe(periods=90) -> tail(90).
    source = service_path.read_text()
    periods = int(
        re.search(r"predict_from_model\(cls, model: Prophet, periods: int = (\d+)\)", source).group(1)
    )

    markets = {}
    sources = [record(service_path, root, "future-frame periods the app predicts")]
    for market in ("ihsg", "usdidr"):
        model_path = models_dir / f"{market}_prophet_model.joblib"
        sources.append(record(model_path, root, "saved Prophet model (history + predict)"))
        model = joblib.load(model_path)
        future = model.make_future_dataframe(periods=periods)
        forecast = model.predict(future)[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail(periods)
        history = model.history[["ds", "y"]]
        markets[market] = {
            "trainedTo": str(history["ds"].max().date()),
            "historyFrom": str(history["ds"].min().date()),
            "historyPoints": int(len(history)),
            "history": [
                [str(d.date()), round(float(y), 2)]
                for d, y in zip(history["ds"].tail(260), history["y"].tail(260))
            ],
            "forecast": [
                [
                    str(row.ds.date()),
                    round(float(row.yhat), 2),
                    round(float(row.yhat_lower), 2),
                    round(float(row.yhat_upper), 2),
                ]
                for row in forecast.itertuples()
            ],
        }
        print(
            f"  ijo {market}: {markets[market]['historyFrom']} -> {markets[market]['trainedTo']}"
            f" ({markets[market]['historyPoints']} points, {len(markets[market]['forecast'])} ahead)"
        )

    return {
        "exhibit": "ijo",
        "sources": sources,
        "periods": periods,
        "markets": markets,
    }


# ── Tafsir ────────────────────────────────────────────────────────────────────

QUESTIONS = [
    "When is fasting prescribed in Ramadan?",
    "Why did Yusuf forgive his brothers?",
    "What is said about the night of Al-Qadr?",
    "Mengapa riba diharamkan?",
]

JOIN = {
    "to", "of", "the", "and", "in", "for", "on", "from", "with", "about", "was", "his", "their",
}
POSS = re.compile(r"\b(Allah|Yusuf|Nuh|Musa|Ibrahim|Prophet|Messenger)s\b")


def split_heading(text: str) -> tuple[str, str]:
    """The source fuses each passage's heading into its first sentence.

    Heading ends at an early ')', else before the first capitalised word (2+
    words in) that is followed by an ordinary lowercase word. Same rule as
    `.motion-mock/scripts/tafsir_bm25.py`, which is what the mock's captions
    were scored against.
    """
    words = text.split()
    for k in range(min(14, len(words))):
        if words[k].endswith(")"):
            return " ".join(words[: k + 1]), " ".join(words[k + 1 :])
    for k in range(2, min(14, len(words) - 1)):
        if words[k][:1].isupper() and words[k + 1][:1].islower() and words[k + 1] not in JOIN:
            return " ".join(words[:k]), " ".join(words[k:])
    return "", text


def excerpt(body: str, limit: int = 520) -> str:
    """End on a sentence boundary, never mid-word."""
    if len(body) <= limit:
        return body
    return body[: body.rfind(". ", 0, limit) + 1]


def build_tafsir(root: Path) -> dict:
    import time

    from rank_bm25 import BM25Okapi

    data_dir = root / "data"
    csv_path = data_dir / "clean_dataset.csv"
    dense_path = data_dir / "dense_embeddings.npy"
    index_path = data_dir / "embedding_index.csv"
    for path in (csv_path, dense_path, index_path):
        if not path.exists():
            raise SystemExit(f"missing Tafsir artefact: {path}")

    frame = pd.read_csv(csv_path)
    index = pd.read_csv(index_path)
    dense = np.load(dense_path, mmap_mode="r")
    if len(index) != len(frame):
        raise SystemExit(
            f"index has {len(index)} rows but the corpus has {len(frame)} passages"
        )

    tokenizer = lambda text: str(text).lower().split()  # noqa: E731 — the app's own
    bm25 = BM25Okapi([tokenizer(text) for text in frame["text"].fillna("")])

    questions = []
    for question in QUESTIONS:
        started = time.perf_counter()
        scores = bm25.get_scores(tokenizer(question))
        top = np.argsort(scores)[::-1][:3]
        elapsed_ms = (time.perf_counter() - started) * 1000
        hits = []
        for i in top:
            row = frame.iloc[i]
            head, body = split_heading(str(row["text"]))
            hits.append(
                {
                    "sura": str(row["sura_name"]),
                    "ayah": [int(row["tafsir_ayah_start"]), int(row["tafsir_ayah_end"])],
                    "score": round(float(scores[i]), 2),
                    "head": POSS.sub("\\1\u2019s", head),
                    "body": POSS.sub("\\1\u2019s", excerpt(body)),
                }
            )
        questions.append({"q": question, "ms": round(elapsed_ms, 1), "hits": hits})
        print(f"  tafsir {elapsed_ms:.1f} ms · {question} -> {hits[0]['sura']} {hits[0]['ayah']}")

    return {
        "exhibit": "tafsir",
        "sources": [
            record(csv_path, root, "passages; the 'text' column is what BM25 indexes"),
            record(dense_path, root, "dense index; shape recorded for the caption"),
            record(index_path, root, "row count must equal the passage count"),
        ],
        "passages": int(len(frame)),
        "tokenizer": "text.lower().split()",
        "dense": {
            "run": False,
            "model": "intfloat/multilingual-e5-large",
            "indexDim": int(dense.shape[1]),
            "queryDim": 1024,
        },
        "questions": questions,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--red-devil",
        type=Path,
        default=Path.home() / "Downloads/Archives/Packaged Folders/Red-Devil-Dynamics--main",
    )
    parser.add_argument("--ijo", type=Path, default=Path.home() / "IHSGIjoPlis")
    parser.add_argument(
        "--tafsir",
        type=Path,
        default=Path.home() / "Downloads/Archives/Packaged Folders/kathir",
    )
    parser.add_argument("--out", type=Path, default=Path("data/exhibits"))
    args = parser.parse_args()

    for name, root in (
        ("Red Devil", args.red_devil),
        ("IJO", args.ijo),
        ("Tafsir", args.tafsir),
    ):
        if not root.exists():
            raise SystemExit(f"{name} source directory does not exist: {root}")

    print("Red Devil Dynamics")
    write(args.out, "red-devil.json", build_red_devil(args.red_devil))
    print("IJO PLIS")
    write(args.out, "ijo.json", build_ijo(args.ijo))
    print("Tafsir")
    write(args.out, "tafsir.json", build_tafsir(args.tafsir))
    print("ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
