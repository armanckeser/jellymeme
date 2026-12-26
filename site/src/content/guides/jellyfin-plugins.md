---
title: "Best Jellyfin plugins and companion apps (2026)"
description: "Jellyfin plugins and apps by job: metadata, subtitles, skip intro, requests, stats and clients, with install steps and Jellyfin 12 notes."
h1: "Best Jellyfin plugins and companion apps (2026)"
card: "Jellyfin plugins and apps, sorted by job"
order: 2
updated: "2026-12-24"
jsonLd: "{\"@context\":\"https://schema.org\",\"@type\":\"FAQPage\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"Do I need to remove plugins before upgrading to Jellyfin 12?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Yes for third-party plugins. The Jellyfin 12.0 release notes say to remove them first, because plugins built for 10.11 will not load on 12. Take a full backup, upgrade, then add each plugin back once the author has a 12 build. Most official plugins have 12 builds. Bookshelf is deprecated in 12, and AniSearch still targets 10.11.\"}},{\"@type\":\"Question\",\"name\":\"Why are my plugins not working after an update?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Plugins are built for a particular server version. Check that the author has a release for yours, install that build and restart Jellyfin. On 12, a disabled plugin also stays disabled after a restart, so check the plugin list. If a plugin still fails, uninstall the plugin, restart Jellyfin, then install the plugin again.\"}},{\"@type\":\"Question\",\"name\":\"Why is the plugin catalog empty or showing an error?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Open Dashboard, Plugins, Manage Repositories and confirm the official URL is https://repo.jellyfin.org/files/plugin/manifest.json. The server itself has to reach that address, so check DNS inside the container. The catalog also hides versions that do not match your server.\"}},{\"@type\":\"Question\",\"name\":\"Which skip intro plugin should I use?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Intro Skipper if your server can spare the processing time to analyse your files. TheIntroDB if you would rather use timestamps other people have submitted. Chapter Segments Provider if your files already have named chapters.\"}},{\"@type\":\"Question\",\"name\":\"Why is there no skip button on my TV?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Run the Media segment scan task in the dashboard, then open the playback settings in that TV app and set what happens for each segment type. Every player has separate segment settings.\"}},{\"@type\":\"Question\",\"name\":\"Why are subtitles out of sync when transcoding?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Reported in jellyfin issue #14937. In the web player's subtitle settings, Always burn in subtitle when transcoding keeps subtitles in step, and transcoding gets slower. Other apps may not have the same switch.\"}},{\"@type\":\"Question\",\"name\":\"Can I see what everyone on my server has watched?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Yes. Playback Reporting records plays inside Jellyfin. Jellystat, Streamystats and Tracearr are separate dashboards with more charts.\"}},{\"@type\":\"Question\",\"name\":\"Is there a Spotify Wrapped for Jellyfin?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"For music, Jellyfin Rewind makes a yearly recap from your listening history.\"}},{\"@type\":\"Question\",\"name\":\"Are third-party plugins safe?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"A plugin runs inside the Jellyfin server, so treat installing one like running any program on that machine. Prefer projects with public source and recent releases, keep the number small and back up before upgrades. The older SSO plugin by 9p4 is archived, so look elsewhere for single sign-on.\"}}]}"
---
<p>
      A list of Jellyfin plugins, companion apps and players, sorted by the job you want done. Picks
      come from the official plugin catalog, awesome-jellyfin and common r/jellyfin questions.
      Every project here had a commit or release between December 2025 and November 2026.
      The last section includes Jellymeme, which I make.
</p>
<ul>
<li><a href="#metadata">Metadata, artwork and collections</a></li>
<li><a href="#subtitles">Subtitles</a></li>
<li><a href="#skip-intro">Skip intro and credits</a></li>
<li><a href="#interface">Home screen and web interface</a></li>
<li><a href="#requests">Requests and invites</a></li>
<li><a href="#stats">Stats and history</a></li>
<li><a href="#admin">Server chores and sign-in</a></li>
<li><a href="#apps">Jellyfin apps for TV, phone and desktop</a></li>
<li><a href="#extras">Fun extras</a></li>
<li><a href="#faq">FAQ</a></li>
</ul>
<h2 id="install">How to install a Jellyfin plugin</h2>
<ol>
<li>Open <strong>Dashboard → Plugins</strong> and pick a plugin from the available list.</li>
<li>
        For a third-party plugin, first open <strong>Manage Repositories</strong> on that page and add
        the author's repository URL.
</li>
<li>Install, then restart Jellyfin.</li>
</ol>
<p>
      On Jellyfin 12, check that a third-party plugin has a 12 build.
<a href="https://jellyfin.org/posts/jellyfin-release-12.0/" rel="noopener">The 12.0 release notes</a>
      say plugins built for 10.11 will not load.
</p>

<h2 id="metadata">Metadata, artwork and collections</h2>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-tmdbboxsets" rel="noopener">TMDb Box Sets</a></h3>
<p>Builds movie collections from TMDb, with a scheduled task that adds new films. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-fanart" rel="noopener">Fanart</a></h3>
<p>Pulls posters and other images from fanart.tv. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-tvdb" rel="noopener">TheTVDB</a></h3>
<p>Adds TheTVDB as a metadata source for shows. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-anilist" rel="noopener">AniList and AniDB</a></h3>
<p>Anime metadata. AniDB is a separate plugin in the same catalog. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/jyourstone/jellyfin-smartlists-plugin" rel="noopener">SmartLists</a></h3>
<p>Playlists and collections that update from rules you set. Current builds need Jellyfin 12. <em>Plugin. Add this repository:</em></p>
<pre><code>https://raw.githubusercontent.com/jyourstone/jellyfin-plugin-manifest/main/manifest.json</code></pre>
<h3><a href="https://github.com/fscorrupt/posterizarr" rel="noopener">Posterizarr</a></h3>
<p>Makes posters and overlays automatically. <em>Separate app, Docker.</em></p>
<h2 id="subtitles">Subtitles</h2>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-opensubtitles" rel="noopener">Open Subtitles</a></h3>
<p>Downloads subtitles from opensubtitles.com, with languages set per library. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-subtitleextract" rel="noopener">Subtitle Extract</a></h3>
<p>Extracts embedded subtitles ahead of time, so playback does not wait for extraction. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/josdion/subbuzz" rel="noopener">Subbuzz</a></h3>
<p>Searches several subtitle sites from inside Jellyfin. <em>Plugin. Add the repository for your server version (this one is for Jellyfin 12):</em></p>
<pre><code>https://raw.githubusercontent.com/josdion/subbuzz/master/repo/jellyfin_12.json</code></pre>
<h3><a href="https://github.com/morpheus65535/bazarr" rel="noopener">Bazarr</a></h3>
<p>Finds and downloads subtitles for a library managed by Sonarr and Radarr. <em>Separate app, Docker.</em></p>
<h3><a href="https://github.com/McCloudS/subgen" rel="noopener">Subgen</a></h3>
<p>Writes subtitles from the audio with Whisper, for files that have none to download. <em>Separate app, Docker. Hooks into Bazarr or the Webhook plugin.</em></p>
<h2 id="skip-intro">Skip intro and credits</h2>
<p>These plugins only mark where the intro is. Your player decides whether to show a skip button or skip automatically, usually under the playback settings.</p>
<h3><a href="https://github.com/intro-skipper/intro-skipper" rel="noopener">Intro Skipper</a></h3>
<p>Finds intros and credits by comparing audio on your own server. The current release needs Jellyfin 12.4 or newer and jellyfin-ffmpeg, which the official container includes. <em>Plugin. Add this repository:</em></p>
<pre><code>https://intro-skipper.org/manifest.json</code></pre>
<p>The address shows no manifest in a browser. Paste the address into Jellyfin.</p>
<h3><a href="https://github.com/TheIntroDB/jellyfin-plugin" rel="noopener">TheIntroDB</a></h3>
<p>Uses timestamps shared by a community database, covering intros, recaps, credits and previews. Needs Jellyfin 12. <em>Plugin. Add this repository:</em></p>
<pre><code>https://raw.githubusercontent.com/TheIntroDB/jellyfin-plugin/main/manifest.json</code></pre>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-chapter-segments" rel="noopener">Chapter Segments Provider</a></h3>
<p>Turns named chapters already in your files into skippable segments. <em>Plugin. Official catalog.</em></p>
<h2 id="interface">Home screen and web interface</h2>
<p>These change the web interface, so do not expect every TV or phone app to show the changes.</p>
<h3><a href="https://github.com/n00bcodr/Jellyfin-Enhanced" rel="noopener">Jellyfin Enhanced</a></h3>
<p>Keyboard shortcuts, quality tags on posters, and Seerr search and requests. Many features start switched off. Builds for 12 and 10.11. <em>Plugin. Add this repository:</em></p>
<pre><code>https://raw.githubusercontent.com/n00bcodr/jellyfin-plugins/main/manifest.json</code></pre>
<h3><a href="https://github.com/IAmParadox27/jellyfin-plugin-home-sections" rel="noopener">Home Screen Sections</a></h3>
<p>Adds rows to the home screen. Also needs the File Transformation and Plugin Pages plugins. <em>Plugin. Add this repository:</em></p>
<pre><code>https://www.iamparadox.dev/jellyfin/plugins/manifest.json</code></pre>
<h3><a href="https://github.com/IAmParadox27/jellyfin-plugin-media-bar" rel="noopener">Media Bar</a></h3>
<p>A large rotating banner of titles at the top of the home screen. Needs File Transformation. <em>Plugin. Same repository as Home Screen Sections:</em></p>
<pre><code>https://www.iamparadox.dev/jellyfin/plugins/manifest.json</code></pre>
<h2 id="requests">Requests and invites</h2>
<h3><a href="https://github.com/seerr-team/seerr" rel="noopener">Seerr</a></h3>
<p>Family and friends ask for movies and shows, and you approve. Seerr is the successor to Overseerr and Jellyseerr, and Overseerr's repository is now archived. <em>Separate app, Docker.</em></p>
<h3><a href="https://github.com/wizarrrr/wizarr" rel="noopener">Wizarr</a></h3>
<p>Invite links that create accounts for new users. <em>Separate app, Docker.</em></p>
<h2 id="stats">Stats and history</h2>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-playbackreporting" rel="noopener">Playback Reporting</a></h3>
<p>Records who watched what and when, inside the Jellyfin dashboard. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/CyferShepard/Jellystat" rel="noopener">Jellystat</a></h3>
<p>A statistics dashboard for Jellyfin. <em>Separate app, Docker.</em></p>
<h3><a href="https://github.com/fredrikburmester/streamystats" rel="noopener">Streamystats</a></h3>
<p>Statistics and charts from the Jellyfin API. The project tests against 12.0 and 10.11. <em>Separate app, Docker.</em></p>
<h3><a href="https://github.com/connorgallopo/Tracearr" rel="noopener">Tracearr</a></h3>
<p>Live streams, history and account-sharing alerts across Jellyfin, Plex and Emby servers. <em>Separate app, Docker.</em></p>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-trakt" rel="noopener">Trakt</a></h3>
<p>Sends what you watch to your Trakt account. <em>Plugin. Official catalog.</em></p>
<h2 id="admin">Server chores and sign-in</h2>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-webhook" rel="noopener">Webhook</a></h3>
<p>Sends server events, such as new items, to Discord and other services. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/shemanaev/jellyfin-plugin-media-cleaner" rel="noopener">Media Cleaner</a></h3>
<p>Deletes watched media after a period you choose. Media Cleaner deletes files from disk. Test on one library first. <em>Plugin. Add this repository:</em></p>
<pre><code>https://raw.githubusercontent.com/shemanaev/jellyfin-plugin-repo/master/manifest.json</code></pre>
<h3><a href="https://github.com/Maintainerr/Maintainerr" rel="noopener">Maintainerr</a></h3>
<p>Rule-based cleanup of media nobody watches. <em>Separate app, Docker.</em></p>
<h3><a href="https://github.com/jellyfin/jellyfin-plugin-ldapauth" rel="noopener">LDAP Authentication</a></h3>
<p>Signs users in against an LDAP directory. <em>Plugin. Official catalog.</em></p>
<h3><a href="https://github.com/ZL154/JellyfinSecurity" rel="noopener">Jellyfin Security</a></h3>
<p>Two-factor sign-in, passkeys and OIDC. Before you turn on two-factor sign-in, read how to get back in if you lose the second factor. <em>Plugin. Add this repository:</em></p>
<pre><code>https://raw.githubusercontent.com/ZL154/JellyfinSecurity/main/manifest.json</code></pre>
<h2 id="apps">Jellyfin apps for TV, phone and desktop</h2>
<p>
      Start with the official app for your device. Try another app if playback fails or the layout does not suit you.
      Store links are on each project page.
</p>
<dl>
<dt>Android TV, Google TV, Fire TV</dt>
<dd><a href="https://github.com/jellyfin/jellyfin-androidtv" rel="noopener">Jellyfin for Android TV</a> · <a href="https://github.com/damontecres/Wholphin" rel="noopener">Wholphin</a> · <a href="https://github.com/Moonfin-Client/Moonfin-Core" rel="noopener">Moonfin</a></dd>
<dt>Apple TV</dt>
<dd><a href="https://github.com/jellyfin/Swiftfin" rel="noopener">Swiftfin</a> · <a href="https://github.com/Moonfin-Client/Moonfin-Core" rel="noopener">Moonfin</a></dd>
<dt>iPhone and iPad</dt>
<dd><a href="https://github.com/jellyfin/jellyfin-ios" rel="noopener">Jellyfin for iOS</a> · <a href="https://github.com/jellyfin/Swiftfin" rel="noopener">Swiftfin</a> · <a href="https://github.com/streamyfin/streamyfin" rel="noopener">Streamyfin</a></dd>
<dt>Android phones</dt>
<dd><a href="https://github.com/jellyfin/jellyfin-android" rel="noopener">Jellyfin for Android</a> · <a href="https://github.com/jarnedemeulemeester/findroid" rel="noopener">Findroid</a> · <a href="https://github.com/streamyfin/streamyfin" rel="noopener">Streamyfin</a></dd>
<dt>Windows, macOS, Linux</dt>
<dd><a href="https://github.com/jellyfin/jellyfin-desktop" rel="noopener">Jellyfin Desktop</a> · <a href="https://github.com/DonutWare/Fladder" rel="noopener">Fladder</a></dd>
<dt>Samsung, LG, Roku, Xbox</dt>
<dd><a href="https://jellyfin.org/downloads/clients/all" rel="noopener">Official apps</a></dd>
<dt>Kodi</dt>
<dd><a href="https://github.com/jellyfin/jellyfin-kodi" rel="noopener">Jellyfin for Kodi</a></dd>
<dt>Music</dt>
<dd><a href="https://github.com/finamp-app/finamp" rel="noopener">Finamp (phone and desktop)</a> · <a href="https://github.com/jeffvli/feishin" rel="noopener">Feishin (desktop)</a></dd>
</dl>
<h2 id="extras">Fun extras</h2>

<h3><a href="https://github.com/NeptuneHub/AudioMuse-AI" rel="noopener">AudioMuse-AI</a></h3>
<p>
      Builds playlists from how your music sounds. <em>Separate app, Docker, with an optional Jellyfin
      plugin.</em>
</p>

<h3><a href="https://github.com/Chaphasilor/jellyfin-rewind" rel="noopener">Jellyfin Rewind</a></h3>
<p>A yearly recap of your music listening. <em>Runs in the browser.</em></p>

<h3><a href="https://github.com/chrisbenincasa/tunarr" rel="noopener">Tunarr</a></h3>
<p>Turns your library into your own live TV channels. <em>Separate app, Docker.</em></p>

<h3><a href="https://github.com/arnolicious/jelly-clipper" rel="noopener">jelly-clipper</a></h3>
<p>Cut video clips from your library and share them with other users of your server. <em>Separate app, Docker.</em></p>

<h3><a href="https://github.com/TechSquidTV/Cliparr" rel="noopener">Cliparr</a></h3>
<p>
      Trim a scene from Jellyfin, Plex or a local file, add subtitles and export video, audio or a
      GIF. <em>Separate app, Docker.</em>
</p>

<h3><a href="https://github.com/armanckeser/jellymeme" rel="noopener">Jellymeme</a></h3>
<p>
      My project. Describe a line or a scene, and Jellymeme searches your subtitles for the moment,
      then exports a GIF, clip or still with captions. Add a show or film first. After that, a search finds the scene
      without the episode number.
</p>
<figure>
<video src="/gifs/tears-of-steel.mp4" poster="/gifs/tears-of-steel.jpg" width="480" height="214" autoplay loop muted playsinline preload="none" aria-label="A captioned GIF from Tears of Steel, made with Jellymeme from the description: when he admits the robot hand freaks him out"></video>
<figcaption>
        Made from "when he admits the robot hand freaks him out". <i>Tears of Steel</i> © Blender
        Foundation, <a href="https://creativecommons.org/licenses/by/3.0/" rel="noopener">CC BY 3.0</a>.
</figcaption>
</figure>
<p>
      You sign in with your Jellyfin account, so Jellymeme sees only what that account can open. Needs English
      text subtitles; picture subtitles (PGS and VobSub) are skipped. Free and open source under AGPL-3.0.
<em>Separate app, Docker:</em>
</p>
<pre><code>docker run -d --name jellymeme --restart unless-stopped \
  -p 8080:8080 -v jellymeme-data:/data \
  -e AUTH_PASSWORD=change-me \
  --add-host host.docker.internal:host-gateway \
  ghcr.io/armanckeser/jellymeme:latest</code></pre>
<p>
      Then open <code>http://&lt;server&gt;:8080</code>, type that password and connect your Jellyfin account. Docker Compose and app stores are in the
<a href="https://github.com/armanckeser/jellymeme#install" rel="noopener">README</a>. Use Jellymeme at home or over a VPN, or put a reverse proxy with HTTPS in front.
</p>

<h2 id="faq">FAQ</h2>
<h3>Do I need to remove plugins before upgrading to Jellyfin 12?</h3>
<p>Yes for third-party plugins. The Jellyfin 12.0 release notes say to remove them first, because plugins built for 10.11 will not load on 12. Take a full backup, upgrade, then add each plugin back once the author has a 12 build. Most official plugins have 12 builds. Bookshelf is deprecated in 12, and AniSearch still targets 10.11.</p>
<h3>Why are my plugins not working after an update?</h3>
<p>Plugins are built for a particular server version. Check that the author has a release for yours, install that build and restart Jellyfin. On 12, a disabled plugin also stays disabled after a restart, so check the plugin list. If a plugin still fails, uninstall the plugin, restart Jellyfin, then install the plugin again.</p>
<h3>Why is the plugin catalog empty or showing an error?</h3>
<p>Open Dashboard, Plugins, Manage Repositories and confirm the official URL is https://repo.jellyfin.org/files/plugin/manifest.json. The server itself has to reach that address, so check DNS inside the container. The catalog also hides versions that do not match your server.</p>
<h3>Which skip intro plugin should I use?</h3>
<p>Intro Skipper if your server can spare the processing time to analyse your files. TheIntroDB if you would rather use timestamps other people have submitted. Chapter Segments Provider if your files already have named chapters.</p>
<h3>Why is there no skip button on my TV?</h3>
<p>Run the Media segment scan task in the dashboard, then open the playback settings in that TV app and set what happens for each segment type. Every player has separate segment settings.</p>
<h3>Why are subtitles out of sync when transcoding?</h3>
<p>Reported in <a href="https://github.com/jellyfin/jellyfin/issues/14937" rel="noopener">jellyfin issue #14937</a>. In the web player's subtitle settings, Always burn in subtitle when transcoding keeps subtitles in step, and transcoding gets slower. Other apps may not have the same switch.</p>
<h3>Can I see what everyone on my server has watched?</h3>
<p>Yes. Playback Reporting records plays inside Jellyfin. Jellystat, Streamystats and Tracearr are separate dashboards with more charts.</p>
<h3>Is there a Spotify Wrapped for Jellyfin?</h3>
<p>For music, Jellyfin Rewind makes a yearly recap from your listening history.</p>
<h3>Are third-party plugins safe?</h3>
<p>A plugin runs inside the Jellyfin server, so treat installing one like running any program on that machine. Prefer projects with public source and recent releases, keep the number small and back up before upgrades. The older SSO plugin by 9p4 is archived, so look elsewhere for single sign-on.</p>
<p>
      Looking for more?
<a href="https://github.com/awesome-jellyfin/awesome-jellyfin" rel="noopener">awesome-jellyfin</a>
      keeps a far longer list.
</p>
