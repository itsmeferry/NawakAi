# Patch workflow: baris Golden di notifikasi Telegram

Di `.github/workflows/backtest-bot.yml`, step Telegram, setelah baris
`SCORE_LINE=$(grep -E "Skor Live Backtest:" ...)` tambahkan:

```bash
GOLDEN_LINE=$(grep -E "Skor Golden Dataset:" docs/reports/backtest-latest.md 2>/dev/null | head -n 1 | sed 's/\*//g' || true)
[ -z "$GOLDEN_LINE" ] && GOLDEN_LINE="Golden: -"
```

Lalu ubah format MESSAGE menjadi menyertakan `%s` tambahan untuk
`$GOLDEN_LINE` setelah `$SCORE_LINE`. Jangan ubah nama secret apa pun.
