import type { Metadata } from 'next';
import InfrastructurePageClient from './InfrastructurePageClient';

export const metadata: Metadata = {
  title: 'Infrastructure | RepairCart by Inchell Corporation',
  description: '40,000 sq ft facility with 10,000 sq ft of clean rooms (Class 1000 bonding, Class 10,000 assembly, Class 100K polarizer).',
};

export default function InfrastructurePage() {
  return <InfrastructurePageClient />;
}
