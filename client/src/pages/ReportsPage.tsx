import React, { useState } from 'react';
import { Download, FileText, CheckCircle2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAirQuality } from '../hooks/useAirQuality';

export const ReportsPage: React.FC = () => {
  const { airQuality } = useAirQuality();
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const reports = [
    {
      id: 'rep-1',
      title: `Weekly Air Quality & Exposure Summary — ${airQuality.city}`,
      period: 'Nov 19 – Nov 26, 2026',
      avgAqi: airQuality.aqi,
      highlights: '78% of family time spent in Good/Moderate indoor zones.',
      format: 'PDF / CSV',
    },
    {
      id: 'rep-2',
      title: 'Monthly Commute & Carbon Savings Report',
      period: 'November 2026',
      avgAqi: 68,
      highlights: '48.6 kg CO₂ saved across 284 km of Metro and EV travel.',
      format: 'PDF',
    },
    {
      id: 'rep-3',
      title: 'Family Respiratory Safety Log',
      period: 'Q4 2026 Preview',
      avgAqi: 64,
      highlights: 'Zero high-exposure outdoor incidents recorded for sensitive members.',
      format: 'CSV',
    },
  ];

  const handleDownloadPreview = (id: string) => {
    setDownloadedId(id);
    setTimeout(() => setDownloadedId(null), 2500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Air Quality &amp; Health Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review and export weekly exposure summaries and eco-impact reports (Phase 1 Preview).
          </p>
        </div>
        <Badge variant="info">Phase 2: Automated PDF Export</Badge>
      </div>

      <div className="space-y-3">
        {reports.map((rep) => (
          <Card key={rep.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{rep.title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {rep.period} • Avg Exposure: {rep.avgAqi} AQI • Format: {rep.format}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">{rep.highlights}</p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownloadPreview(rep.id)}
              className="shrink-0"
            >
              {downloadedId === rep.id ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Demo Export Ready
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Export Preview
                </>
              )}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
};
