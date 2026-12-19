import pandas as pd


def sma(values, window):
    series = pd.Series(values, dtype="float64")
    return series.rolling(window=window, min_periods=window).mean().tolist()


def ema(values, window):
    series = pd.Series(values, dtype="float64")
    return series.ewm(span=window, adjust=False).mean().tolist()


def rsi(values, window=14):
    series = pd.Series(values, dtype="float64")
    delta = series.diff()
    gains = delta.clip(lower=0)
    losses = -delta.clip(upper=0)
    average_gain = gains.rolling(window=window, min_periods=window).mean()
    average_loss = losses.rolling(window=window, min_periods=window).mean()
    rs = average_gain / average_loss.replace(0, float("nan"))
    return (100 - (100 / (1 + rs))).fillna(0).tolist()
