# EMBED — putting Tradie-QuoteTool on another site

The `/embed` route is a header-free, footer-free version of the quick estimate
tool. It works inside an iframe on any website (including a WordPress page) and
posts messages to the host page so the host can react.

## Basic iframe

```html
<iframe
  id="tradie-quotetool"
  src="https://aussieplatform.app/embed"
  style="width:100%;border:0;min-height:900px"
  title="Free quote estimate tool"
></iframe>
```

## Auto-sizing iframe (recommended)

The embed posts its height to the parent window, so the host can resize the
iframe automatically:

```html
<iframe
  id="tradie-quotetool"
  src="https://aussieplatform.app/embed"
  style="width:100%;border:0"
  title="Free quote estimate tool"
></iframe>

<script>
  window.addEventListener('message', function (event) {
    if (!event.data || event.data.type !== 'tradie-quotetool-height') return;
    document.getElementById('tradie-quotetool').style.height =
      (event.data.height + 20) + 'px';
  });
</script>
```

## Reacting to estimates

Every time the customer creates or changes an estimate, the embed posts an
`estimate` message. The host page can use this to scroll, show a contact
button, or fire analytics:

```js
window.addEventListener('message', function (event) {
  if (!event.data || event.data.type !== 'tradie-quotetool-estimate') return;
  console.log('Estimate:', event.data.trade, event.data.job, event.data.total);
  // e.g. show your own "Request a callback" button now that there is a number:
  // document.getElementById('callback-cta').style.display = 'block';
});
```

### Message reference

| type | fields | when |
|---|---|---|
| `tradie-quotetool-height` | `height` (px) | on load and whenever the embed resizes |
| `tradie-quotetool-estimate` | `trade`, `job`, `total` (number, dollars) | whenever the estimate total changes |

## WordPress

Paste the iframe HTML into a **Custom HTML** block, or use the shortcode plan
in `PLUGIN-PORT.md` (the plugin renders the same `/embed` route).

## Changing the base URL

All embed code uses the canonical base from `SITE_URL` (see
`src/lib/site.ts`, overridable with the `NEXT_PUBLIC_SITE_URL` environment
variable). When self-hosting, change that one value and the embed URLs update
everywhere.
