# FinancePath Germany

Private job search and application tracker for Germany. The browser client manages job matches, CV drafts and applications. The worker serves the client, job feed and owner-only profile endpoint.

## Build and verify

Use Node.js 22 or newer and Bash. No dependency installation is needed.

```sh
bash build.sh
node validate-artifact.mjs
node --check app.js
```

The build embeds the client in the worker and writes dist/server/index.js. Without a local Sites manifest the build creates an empty test manifest. This checkout is intentionally detached from the live project.

## Deployment and privacy

Use an access-controlled worker host with a trusted identity gateway. It must strip incoming identity headers and supply verified identity itself. Keep direct worker access disabled. Static hosting alone cannot run the API.

Leave WORKSPACE_OWNER and APPLICANTS_0 through APPLICANTS_4 unset for a data-free deployment. The original host supplies these privately. Never commit their values, CVs, exports or browser storage. Browser data stays on its original origin and will not follow a new deployment.

Source snapshot from Sites commit a8f7d87ba80336e63cb807cebc7f2c681b4974b0. Earlier history and live hosting configuration are excluded.
