import React from 'react';
import {
  LineChart, Line, BarChart, Bar, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { ChartKind, GeneratedChart, RechartData } from '../types';
import { CHART_COLORS } from '../constants';

interface ChartComponentProps {
  chartConfig: GeneratedChart;
  data: RechartData[];
}

const ChartComponent: React.FC<ChartComponentProps> = ({ chartConfig, data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-4 mb-4 text-center text-gray-500">
        <h4 className="text-lg font-semibold mb-2">{chartConfig.title}</h4>
        <p>No data available for this chart.</p>
      </div>
    );
  }

  const { kind, dataKey, xAxis, yAxis, title, description } = chartConfig;

  const renderChart = () => {
    switch (kind) {
      case ChartKind.BAR:
      case ChartKind.HISTOGRAM: // Simulate histogram with BarChart
        return (
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xAxis || dataKey[0]} angle={-15} textAnchor="end" height={50} />
            <YAxis dataKey={yAxis || dataKey[1]} />
            <Tooltip />
            <Legend />
            {dataKey.slice(1).map((key, index) => ( // First dataKey might be category
              <Bar key={key} dataKey={key} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
            {kind === ChartKind.HISTOGRAM && dataKey.length === 1 && ( // Single dataKey for histogram
                <Bar key={dataKey[0]} dataKey={dataKey[0]} fill={CHART_COLORS[0]} />
            )}
          </BarChart>
        );
      case ChartKind.LINE:
        return (
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xAxis || dataKey[0]} />
            <YAxis dataKey={yAxis || dataKey[1]} />
            <Tooltip />
            <Legend />
            {dataKey.slice(1).map((key, index) => ( // First dataKey might be x-axis
              <Line key={key} type="monotone" dataKey={key} stroke={CHART_COLORS[index % CHART_COLORS.length]} activeDot={{ r: 8 }} />
            ))}
          </LineChart>
        );
      case ChartKind.SCATTER:
        return (
          <ScatterChart margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid />
            <XAxis type="number" dataKey={xAxis || dataKey[0]} name={xAxis || dataKey[0]} />
            <YAxis type="number" dataKey={yAxis || dataKey[1]} name={yAxis || dataKey[1]} />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Legend />
            <Scatter name={title} data={data} fill={CHART_COLORS[0]} />
          </ScatterChart>
        );
      default:
        return <p>Unsupported chart type: {kind}</p>;
    }
  };

  return (
    <div className="bg-white shadow rounded-lg p-4 mb-4">
      <h4 className="text-xl font-semibold text-gray-800 mb-2">{title}</h4>
      <p className="text-sm text-gray-600 mb-4">{description}</p>
      <ResponsiveContainer width="100%" height={300}>
        {renderChart()}
      </ResponsiveContainer>
    </div>
  );
};

export default ChartComponent;
