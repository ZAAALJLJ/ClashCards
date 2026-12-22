import React from 'react';
import { Radar } from 'react-chartjs-2';
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend} from 'chart.js';

ChartJS.register( RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend );

const RadarChart = ({ userData, labels, fullLabels }) => {
  const data = {
    labels,
    datasets: [
      {
        label: 'Performance',
        data: userData,
        backgroundColor: 'rgba(205, 235, 91, 0.45)', 
        borderColor: '#CDEB5B', 
        borderWidth: 3,
        pointRadius: 4,
        pointBackgroundColor: '#CDEB5B',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        tooltip: {
            enabled: true,
            callbacks: {
                title: (tooltipItems) => {
                    const index = tooltipItems[0].dataIndex; 
                    return fullLabels[index];
                },
                label: (tooltipItem) => {
                    return `${tooltipItem.raw}%`;
                },
          },
        },
        legend: {
            display: false,
        },
      },
    scales: {
      r: {
        angleLines: { 
            display: true, 
            lineWidth: 2, 
            color: 'rgba(255, 255, 255, 0.25)',  
            borderDash: [5, 5], 
        },
        suggestedMin: 0,
        suggestedMax: 100,
        ticks: {
            stepSize: 20,
            backdropColor: 'transparent',
            color: '#ffffff',
            font: { family: 'Nunito, system-ui, sans-serif', weight: 700 }
        },
        grid: {
            color: 'rgba(255, 255, 255, 0.2)',
        },
        pointLabels: {
            color: '#ffffff',
            font: {
                size: 14,
                family: 'Fredoka, Nunito, system-ui, sans-serif',
                weight: 600
          }
        }
      }
    }
  };

  return <Radar data={data} options={options} />;
};

export default RadarChart;