# Deftones — Beyond the Sound

An independent music journal with thirteen album stories, official sleeve artwork, and a streaming preview player. The site uses HTML, CSS, and JavaScript. The artwork and fonts are served locally. Song previews stream from Apple Music.

## Open locally

Run `python3 -m http.server 8000` from the repository root, then open <http://localhost:8000>.

## Deploy on Render

1. In the [Render dashboard](https://dashboard.render.com/), choose **New → Blueprint**.
2. Connect the GitHub repository `zaynallateef/deftones-beyond-the-sound`. Select `main` and keep the default Blueprint path, `render.yaml`.
3. Review the single Static Site and click **Deploy Blueprint**. Open the `onrender.com` URL shown on the service page after the deployment finishes.

The Blueprint copies the HTML, scripts, stylesheet, artwork, and fonts into `public/` and publishes that directory. It requires no environment variables. Subsequent pushes to `main` deploy automatically while auto-deploy is enabled.

[Render Blueprint documentation](https://render.com/docs/infrastructure-as-code)
