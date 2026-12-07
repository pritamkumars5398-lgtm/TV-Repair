import type { Metadata } from 'next';
import BlogPageClient from './BlogPageClient';

export const metadata: Metadata = {
  title: 'Blog & Insights — Inchell Corporation',
  description: 'Stay updated with the latest industry trends, technical insights, and company news from Inchell Corporation.',
};

export default function BlogPage() {
  return <BlogPageClient />;
}
