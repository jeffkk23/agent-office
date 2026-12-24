#!/usr/bin/env bash
# Check in any script, cron job, or AI agent to Agent Office in 1 line.

# 1) Walk to desk and light up orange
curl -sS -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"digest-bot","title":"Digest Bot","state":"busy","task":"Summarizing 24 papers"}'

sleep 5

# 2) Finish work and walk back to the cafe lounge
curl -sS -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"digest-bot","title":"Digest Bot","state":"idle","task":"Standing by"}'
