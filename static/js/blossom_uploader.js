(function () {
  "use strict";

  var ENDPOINTS = [
    { upload: "https://cdn.iyou.me/upload", origin: "https://cdn.iyou.me" },
    { upload: "http://127.0.0.1:9002/upload", origin: "http://127.0.0.1:9002" },
  ];

  function toHex(buffer) {
    var bytes = new Uint8Array(buffer);
    var out = "";
    for (var i = 0; i < bytes.length; i++) {
      out += bytes[i].toString(16).padStart(2, "0");
    }
    return out;
  }

  function sha256Hex(buffer) {
    return crypto.subtle.digest("SHA-256", buffer).then(toHex);
  }

  function extFor(mime, filename) {
    if (filename && /\.([A-Za-z0-9]{2,5})$/.test(filename)) {
      return filename.split(".").pop().toLowerCase();
    }
    var map = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/webp": "webp",
      "image/gif": "gif",
      "image/bmp": "bmp",
      "video/mp4": "mp4",
      "video/webm": "webm",
      "video/quicktime": "mov",
      "video/x-m4v": "m4v",
    };
    return map[mime] || "bin";
  }

  function putTo(ep, buffer, sha, mime, ext) {
    return fetch(ep.upload, {
      method: "PUT",
      headers: {
        "Content-Type": mime || "application/octet-stream",
        "X-Blossom-SHA-256": sha,
      },
      body: buffer,
    }).then(function (res) {
      if (!res.ok) throw new Error("blossom " + res.status);
      var url = ep.origin + "/" + sha + "." + ext;
      return { sha256: sha, url: url, mime: mime || "application/octet-stream", size: buffer.byteLength, endpoint: ep.origin };
    });
  }

  function upload(buffer, mime, filename) {
    return sha256Hex(buffer).then(function (sha) {
      var ext = extFor(mime, filename);
      var failures = [];
      var attempt = function (i) {
        if (i >= ENDPOINTS.length) {
          throw new Error("blossom upload failed on all endpoints: " + failures.join(", "));
        }
        return putTo(ENDPOINTS[i], buffer, sha, mime, ext).catch(function (err) {
          failures.push(ENDPOINTS[i].origin + ":" + err.message);
          return attempt(i + 1);
        });
      };
      return attempt(0);
    });
  }

  function buildNip94(media) {
    var tags = [];
    if (media.url) tags.push(["url", media.url]);
    if (media.sha256) tags.push(["x", media.sha256]);
    if (media.mime) tags.push(["m", media.mime]);
    if (media.width && media.height) tags.push(["dim", media.width + "x" + media.height]);
    if (media.alt) tags.push(["alt", media.alt]);
    if (media.size) tags.push(["size", String(media.size)]);
    return {
      kind: 1063,
      tags: tags,
      content: media.alt || "",
      created_at: Math.floor(Date.now() / 1000),
      pubkey: "",
      id: "",
      sig: "",
    };
  }

  window.BlossomUploader = {
    sha256Hex: sha256Hex,
    extFor: extFor,
    upload: upload,
    buildNip94: buildNip94,
    ENDPOINTS: ENDPOINTS,
  };
})();
