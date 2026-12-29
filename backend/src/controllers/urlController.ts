import { randomBytes } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import Url from '../models/urlModel';
import { normalizeUrl } from '../utils/normalizeUrl';

const DUPLICATE_KEY = 11000;

const shortUrlFor = (req: Request, shortId: string) => {
  const base = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  return `${base}/api/${shortId}`;
};

export const createShortUrl = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const originalUrl = normalizeUrl(req.body?.originalUrl);
  if (!originalUrl) {
    res.status(400).json({ error: 'Enter a valid http or https URL' });
    return;
  }

  try {
    const existing = await Url.findOne({ originalUrl });
    if (existing) {
      res.json({ shortUrl: shortUrlFor(req, existing.shortId) });
      return;
    }

    // Collisions are very unlikely, but the unique index makes a retry safe.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const { shortId } = await Url.create({
          originalUrl,
          shortId: randomBytes(6).toString('base64url'),
        });
        res.status(201).json({ shortUrl: shortUrlFor(req, shortId) });
        return;
      } catch (error) {
        if ((error as { code?: number }).code !== DUPLICATE_KEY) throw error;
      }
    }
    throw new Error('Could not allocate a short id');
  } catch (error) {
    next(error);
  }
};

export const redirectToOriginalUrl = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const url = await Url.findOneAndUpdate({ shortId: req.params.shortId }, { $inc: { clicks: 1 } });
    if (!url) {
      res.status(404).json({ error: 'Link not found' });
      return;
    }
    // Links saved before validation existed could hold any scheme.
    const target = normalizeUrl(url.originalUrl);
    if (!target) {
      res.status(410).json({ error: 'This link is no longer available' });
      return;
    }
    res.redirect(target);
  } catch (error) {
    next(error);
  }
};
