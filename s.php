<?php
// Public student sites: /s/<slug>  and  /s/<slug>/photo
declare(strict_types=1);
require __DIR__ . '/api/lib.php';
header_remove('Content-Type');
$slug = strtolower(preg_replace('/[^a-z0-9-]/', '', (string)($_GET['slug'] ?? '')));
if ($slug === '') { http_response_code(404); exit('Not found'); }
$st = db()->prepare('SELECT * FROM `sites` WHERE slug = ?'); $st->execute([$slug]); $site = $st->fetch();
if (!$site) { http_response_code(404); header('Content-Type: text/html; charset=utf-8'); exit('<!doctype html><meta charset="utf-8"><title>Not found</title><p style="font-family:sans-serif;padding:40px">No site here yet.</p>'); }
if (isset($_GET['photo'])) {
  $fp = __DIR__ . '/uploads/' . basename((string)$site['photo']);
  if (!$site['photo'] || !file_exists($fp)) { header('Content-Type: image/svg+xml'); header('Cache-Control: public, max-age=300'); exit('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="60" fill="#c7d2fe"/><circle cx="60" cy="48" r="20" fill="#4f46e5"/><rect x="24" y="76" width="72" height="40" rx="20" fill="#4f46e5"/></svg>'); }
  header('Content-Type: ' . (mime_content_type($fp) ?: 'image/jpeg')); header('Cache-Control: public, max-age=300'); readfile($fp); exit;
}
if (!(int)$site['published'] || !$site['published_html']) { http_response_code(404); header('Content-Type: text/html; charset=utf-8'); exit('<!doctype html><meta charset="utf-8"><title>Not published</title><p style="font-family:sans-serif;padding:40px">This site has not been published yet.</p>'); }
// Student-authored HTML runs in a sandbox: no access to the portal's cookies or storage.
header('Content-Type: text/html; charset=utf-8');
header("Content-Security-Policy: sandbox allow-scripts allow-forms allow-popups allow-modals; img-src * data: blob:; media-src *;");
header('X-Frame-Options: SAMEORIGIN');
echo str_replace('{{photo}}', '/s/' . $slug . '/photo', (string)$site['published_html']);
