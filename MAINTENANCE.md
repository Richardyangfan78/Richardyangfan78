# Profile card

[Yangfan Zhang](https://richardyangfan78.github.io/Person_Web/) · [GitHub profile](https://github.com/Richardyangfan78)

The terminal layout is inspired by [Andrew Grant’s GitHub profile](https://github.com/Andrew6rant/Andrew6rant). The two ASCII portraits were made from Yangfan’s public GitHub avatar. Only the text versions are stored here.

## Updating the card

Edit the fields in `profile.mjs` or the character grids in `portrait/`. Use spaces for alignment. The avatar is intentionally fixed so future changes to the GitHub profile photo do not automatically change the art.

Run `node profile.mjs` from this directory with Node.js 22 or later. No package installation is needed. The script regenerates the desktop and mobile SVGs in `assets/` using public GitHub data. The README selects a layout and theme with the HTML picture element. The whole card opens the research website.

[Refresh profile](https://github.com/Richardyangfan78/Richardyangfan78/actions/workflows/profile.yml) runs on changes to those inputs, by manual dispatch, and daily at 16:23 UTC. It uses the repository’s built-in token and commits only changed SVGs. If fetching statistics fails, the previous cards stay live.

## Reading the numbers

- GitHub uptime measures calendar time since the account was created, using Sydney dates.
- Repos includes public repositories owned by this account. Original excludes forks. Stars counts stars received across the public repositories.
- Commits and net lines use [GitHub contributor statistics](https://docs.github.com/en/rest/metrics/statistics#get-all-contributor-commit-activity) for this account’s public, non-fork projects, excluding this profile repository. Merge and empty commits are excluded. GitHub can attribute contributions to co-authors.
- Net lines equals additions minus deletions across tracked text, including datasets and documentation. The green and red counts show additions and deletions. The result differs from a count of source code lines.
