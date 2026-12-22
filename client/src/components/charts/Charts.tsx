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

const PALETTE = ['#D9381E', '#E6A91A', '#1F6E4A', '#F4EEE2', '#4F6D8A', '#8A8072'];
const AXIS_TICK = { color: '#B5AB9A', font: { size: 11, family: 'IBM Plex Mono' } };
const GRID_COLOR = 'rgba(244, 238, 226, 0.08)';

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
              borderColor: '#E6A91A',
              backgroundColor: 'rgba(230, 169, 26, 0.14)',
              fill: true,
              tension: 0.25,
              borderWidth: 2.5,
              pointRadius: 4,
              pointBackgroundColor: '#D9381E',
              pointBorderColor: '#11100E',
              pointBorderWidth: 1.5,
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
      backgroundColor: '#D9381E',
      borderRadius: 0,
    },
  ];
  if (secondaryValues) {
    datasets.push({
      label: secondaryLabel,
      data: secondaryValues,
      backgroundColor: 'rgba(244, 238, 226, 0.18)',
      borderRadius: 0,
    });
  }
  return (
    <div className="h-64 w-full">
      <Bar
        data={{ labels, datasets }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: '#D4C5A8', boxWidth: 12 } } },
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
              borderColor: '#1A1815',
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          plugins: {
            legend: { position: 'bottom', labels: { color: '#D4C5A8', boxWidth: 12, padding: 14 } },
          },
        }}
      />
    </div>
  );
}
