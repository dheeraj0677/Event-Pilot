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

const PALETTE = ['#22D3EE', '#6366F1', '#34D399', '#FBBF24', '#38BDF8', '#94A3B8'];
const AXIS_TICK = { color: '#94A3B8', font: { size: 11 } };
const GRID_COLOR = 'rgba(148, 163, 184, 0.10)';

export function TrendLineChart({
  labels,
  values,
  label = 'Registrations',
}: {
  labels: string[];
  values: number[];
  label?: string;
}) {
  return (
    <div className="h-64 w-full">
      <Line
        data={{
          labels,
          datasets: [
            {
              label,
              data: values,
              borderColor: '#22D3EE',
              backgroundColor: 'rgba(34, 211, 238, 0.12)',
              fill: true,
              tension: 0.38,
              pointRadius: 3,
              pointBackgroundColor: '#38BDF8',
              pointBorderColor: '#060A14',
              pointBorderWidth: 2,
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
  const datasets = [
    {
      label,
      data: values,
      backgroundColor: '#22D3EE',
      borderRadius: 6,
    },
  ];
  if (secondaryValues) {
    datasets.push({
      label: secondaryLabel,
      data: secondaryValues,
      backgroundColor: 'rgba(148, 163, 184, 0.25)',
      borderRadius: 6,
    });
  }
  return (
    <div className="h-64 w-full">
      <Bar
        data={{ labels, datasets }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: '#CBD5E1', boxWidth: 12 } } },
          scales: {
            y: { beginAtZero: true, ticks: { ...AXIS_TICK, precision: 0 }, grid: { color: GRID_COLOR } },
            x: { ticks: AXIS_TICK, grid: { display: false } },
          },
        }}
      />
    </div>
  );
}

export function DistributionDoughnutChart({
  labels,
  values,
}: {
  labels: string[];
  values: number[];
}) {
  return (
    <div className="h-64 w-full">
      <Doughnut
        data={{
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: PALETTE.slice(0, Math.max(labels.length, 1)),
              borderWidth: 2,
              borderColor: '#090F1D',
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: {
            legend: { position: 'bottom', labels: { color: '#CBD5E1', boxWidth: 12, padding: 14 } },
          },
        }}
      />
    </div>
  );
}
