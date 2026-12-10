/// <reference types="astro/client" />

type StudioKVNamespace = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
};

type RuntimeEnv = {
  STUDIO_ACCESS_CODE?: string;
  STUDIO_PASSWORD?: string;
  STUDIO_SESSION_SECRET?: string;
  STUDIO_USE_GITHUB?: string;
  GITHUB_TOKEN?: string;
  GITHUB_OWNER?: string;
  GITHUB_REPO?: string;
  GITHUB_BRANCH?: string;
  SITE_URL?: string;
  CF_PAGES_URL?: string;
  STUDIO_KV?: StudioKVNamespace;
  [key: string]: unknown;
};

declare namespace App {
  interface Locals {
    runtime?: {
      env?: RuntimeEnv;
    };
  }
}
