# Portfolio website

Live at https://johngerges13-oss.github.io

A static site with nothing to install or build. The page reads every personal detail from `profile.json`.

## Change your details

1. On GitHub, open `profile.json` and click the pencil button.
2. Change the text between the quotes. Keep the quotes, commas and brackets as they are.
3. Click **Commit changes**. The live site updates within a few minutes.

If the page shows a message about a typing mistake, it says where to look.

- **Remove a section:** empty its list. For example, `"items": []` under `recommendations`.
- **Change the photo or CV:** upload the new file to `assets`, then update `photo` or `cv` in `profile.json`.
- **Change the colours:** edit the values at the top of `assets/style.css`.

## See it on your computer

Right-click `preview.ps1` and choose **Run with PowerShell**. Opening `index.html` by double-clicking won't work, because browsers block it from reading `profile.json`.
