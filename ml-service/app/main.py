# ml-service/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from app.risk_engine import RiskAnalyzer

app = FastAPI(title="Nivesh Dhara Quant & ML Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

analyzer = RiskAnalyzer()

class PortfolioItem(BaseModel):
    symbol: str
    currentValue: float

class PortfolioRiskRequest(BaseModel):
    holdings: List[PortfolioItem]

@app.get("/")
def health_check():
    return {"status": "online", "service": "Nivesh Dhara ML Risk Engine"}

@app.get("/api/ml/risk/{symbol}")
def get_stock_risk(symbol: str):
    return {"success": True, "data": analyzer.analyze_stock(symbol.upper())}

@app.post("/api/ml/portfolio-risk")
def get_portfolio_risk(payload: PortfolioRiskRequest):
    if not payload.holdings:
        return {
            "success": True,
            "overallRiskLevel": "Low",
            "overallRiskScore": 0,
            "warning": "Your portfolio is currently empty."
        }

    total_val = sum(item.currentValue for item in payload.holdings)
    weighted_score = 0.0
    breakdown = []

    for item in payload.holdings:
        analysis = analyzer.analyze_stock(item.symbol.upper())
        weight = item.currentValue / total_val if total_val > 0 else 0
        weighted_score += analysis["riskScore"] * weight
        breakdown.append({
            "symbol": item.symbol,
            "weightPercent": round(weight * 100, 1),
            "riskLevel": analysis["riskLevel"],
            "riskScore": analysis["riskScore"]
        })

    overall_score = round(weighted_score, 1)
    overall_level = "High" if overall_score >= 68 else "Moderate" if overall_score >= 38 else "Low"

    warning = (
        "High Portfolio Risk Alert: Consider adding defensive FMCG or Banking stocks to balance volatility."
        if overall_level == "High"
        else "Your portfolio risk is well balanced."
    )

    return {
        "success": True,
        "overallRiskLevel": overall_level,
        "overallRiskScore": overall_score,
        "warning": warning,
        "breakdown": breakdown
    }