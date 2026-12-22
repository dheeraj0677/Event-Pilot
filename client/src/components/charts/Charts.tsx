import React from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const PALETTE = ['#0F172A', '#F43F5E', '#D97706', '#4B657D', '#3A7C6D', '#8C8F88'];
const AXIS_TICK = { color: '#64748B', font: { size: 11 } };
const GRID_COLOR = 'rgba(22, 58, 47, 0.08)';

export function TrendLineChart({ labels, values, label = 'Registrations' }: { labels: string[]; values: number[]; label?: string }) {
  return (
    <div className="h-64 w-full">
      <Line
        data={{
          labels,
          datasets: [
            {
              label,
              data: values,
              borderColor: '#0F172A',
              backgroundColor: 'rgba(22, 58, 47, 0.08)',
              fill: true,
              tension: 0.35,
              borderWidth: 2,
              pointRadius: 3,
              pointBackgroundColor: '#F43F5E',
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { ...AXIS_TICK, precision: 0 }, grid: { color: GRID_COLOR } },
            x: { ticks: AXIS_TICK, grid: { display: false } },
          },
        }}
      />
    </div>
  );
}

export function CapacityBarChart({
  labels,
  values,
  secondaryValues,
  label = 'Confirmed',
  secondaryLabel = 'Capacity',
}: {
  labels: string[];
  values: number[];
  secondaryValues?: number[];
  label?: string;
  secondaryLabel?: string;
}) {
  const datasets = [{ label, data: values, backgroundColor: '#0F172A', borderRadius: 6 }];
  if (secondaryValues) {
    datasets.push({ label: secondaryLabel, data: secondaryValues, backgroundColor: '#D2DFD6', borderRadius: 6 });
  }
  return (
    <div className="h-64 w-full">
      <Bar
        data={{ labels, datasets }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: '#334155', boxWidth: 12 } } },
          scales: {
            y: { beginAtZero: true, ticks: { ...AXIS_TICK, precision: 0 }, grid: { color: GRID_COLOR } },
            x: { ticks: AXIS_TICK, grid: { display: false } },
          },
        }}
      />
    </div>
  );
}

export function DistributionDoughnutChart({ labels, values }: { labels: string[]; values: number[] }) {
  return (
    <div className="h-64 w-full">
      <Doughnut
        data={{
          labels,
          datasets: [{ data: values, backgroundColor: PALETTE.slice(0, Math.max(labels.length, 1)), borderWidth: 2, borderColor: '#FFFFFF' }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: { legend: { position: 'bottom', labels: { color: '#334155', boxWidth: 12, padding: 14 } } },
        }}
      />
    </div>
  );
}
