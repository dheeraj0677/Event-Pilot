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

const PALETTE = ['#0B1F3A', '#7A1C33', '#0F766E', '#B45309', '#4338CA', '#64748B'];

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
              borderColor: '#0B1F3A',
              backgroundColor: 'rgba(11, 31, 58, 0.08)',
              fill: true,
              tension: 0.35,
              pointRadius: 3,
              pointBackgroundColor: '#7A1C33',
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 } },
            x: { grid: { display: false } },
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
      backgroundColor: '#0B1F3A',
      borderRadius: 6,
    },
  ];
  if (secondaryValues) {
    datasets.push({
      label: secondaryLabel,
      data: secondaryValues,
      backgroundColor: '#CBD5E1',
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
          plugins: { legend: { position: 'bottom' } },
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 } },
            x: { grid: { display: false } },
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
              borderColor: '#FFFFFF',
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, padding: 14 } },
          },
        }}
      />
    </div>
  );
}
