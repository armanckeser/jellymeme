# Security

**Report a problem privately:** [open a security report](https://github.com/armanckeser/jellymeme/security/advisories/new). Please don't open a public issue.

Fixes go into the latest release only, so update before you report.

## What to expect from Jellymeme

- Jellymeme is made for a home network or a VPN. The app speaks plain HTTP and has one shared password, `AUTH_PASSWORD`, which is off until you set one.
- With a password set, five things answer without the password: the sign-in page, the health check, clip links under `/v1/media/` (each link is signed and opens one clip), finished exports under `/v1/renders/` (each file has a random name), and the Giphy-compatible search, which needs `JELLYMEME_API_KEY` and is off by default.
- Clip links and export links don't expire, and a new password doesn't cancel them. Deleting a cut turns off the links to files made from that cut.
- Jellymeme doesn't limit password guesses, so choose a long password if the app can be reached from outside your network.
- Jellymeme keeps one Jellyfin access token on your server, and everyone with the password searches through that account. The token can do what that Jellyfin user can do. Signing out of Jellymeme deletes the local copy only. To cancel the token, delete the Jellymeme device in Jellyfin under Dashboard → Devices.
