# Deploy RESQ AI to Vercel

1. Push this project to a public GitHub repository.
2. In Vercel, choose **Add New Project** and import the repository.
3. Keep **Framework Preset** set to Next.js.
4. Add variables from `.env.example` only when credentials are available.
5. Deploy.
6. Open the deployment URL and verify `/api/health`.
7. Check the dashboard and incident, route, inventory and delivery pages.
8. Confirm simulated emergency data is not represented as live.
9. Inspect Vercel Runtime Logs for errors.
10. Redeploy after environment-variable changes.

No paid service is required for the core demonstration.
