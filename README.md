# larrry.ink

Static site for `larrry.ink`.

## Structure

- `/` is a tiny personal page.
- `/jeffrey/` is the wordless book reader.
- `/LICENSE.txt` is the CC0 release for the whole site.

## Caddy

The included `Caddyfile` assumes deployment to:

```txt
/home/larrry/workspace/larrry
```

Adjust the `root` path if the repo lives elsewhere.

```caddyfile
larrry.ink {
  root * /home/larrry/workspace/larrry
  redir /jeffrey /jeffrey/ 308
  file_server
}
```
