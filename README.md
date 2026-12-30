# JanGan (जनगण) — Live Population & Circle Map

JanGan ek live demo app hai jahan:
- Public map par anonymous public IDs (JG-XXXX) live move karte dikhte hain
- Users join karke apna status set kar sakte hain (ghar/kaam/raste mein etc.)
- Circle bana kar / invite code se join karke **sirf apne circle** mein exact live location share hoti hai
- Janganana-style dashboard city-wise live counts dikhata hai

## Privacy model (demo)
- Public map par phone number kabhi nahi dikhta; sirf anonymous public ID dikhta hai.
- Public location approx/jittered hoti hai.
- Exact location sirf circle members ko milti hai, aur sharing switch se pause ki ja sakti hai.
- Demo data mein simulated public IDs shamil hain.

## Run

```bash
npm install
npm run dev
```

- Web: http://localhost:5173
- API/Socket: http://localhost:8787

Production build:

```bash
npm run build
npm run start
```

## Demo circle codes
- `PARIVAR` (Delhi)
- `DOST11` (Mumbai)

Invite link format: `http://localhost:5173/?join=PARIVAR`
