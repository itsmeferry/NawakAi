import express, { type Express } from 'express';
import path from 'node:path';

/**
 * Fallback SPA produksi: sajikan aset statis, lalu semua GET non-API
 * diarahkan ke index.html. Express 5 (path-to-regexp v8) menolak pola
 * '*' polos, jadi wildcard wajib bernama: '/*splat'.
 * /api/ dan /hub/ tidak boleh tertelan fallback.
 */
export function registerSpaFallback(app: Express, distDir: string): void {
  app.use(express.static(distDir));
  app.get('/*splat', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/hub/')) {
      next();
      return;
    }
    res.sendFile(path.resolve(distDir, 'index.html'));
  });
}
