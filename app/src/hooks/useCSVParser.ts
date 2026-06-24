import { useState, useEffect, useCallback } from 'react';
import Papa from 'papaparse';
import type { SensorFrame, SensorData } from '@/types';

export function useCSVParser() {
  const [frames, setFrames] = useState<SensorFrame[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const parseCSV = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/samples.csv');
      if (!response.ok) {
        throw new Error(`Failed to load CSV: ${response.status}`);
      }
      const csvText = await response.text();

      const result = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: (field: string | number) => {
          if (typeof field === 'string' && ['Depth (m)', 'Heading (\u00b0)', 'Pitch (\u00b0)', 'Roll (\u00b0)'].includes(field)) {
            return true;
          }
          return false;
        },
      });

      const rows = result.data as Record<string, string | number>[];
      const frameMap = new Map<string, SensorData[]>();

      for (const row of rows) {
        const time = String(row['Reception Time'] || '');
        if (!time) continue;

        const sensorData: SensorData = {
          time,
          location: String(row['Deployment Location'] || ''),
          sensor: String(row['Sensor Name'] || ''),
          depth: Number(row['Depth (m)'] || 0),
          heading: Number(row['Heading (\u00b0)'] || 0),
          pitch: Number(row['Pitch (\u00b0)'] || 0),
          roll: Number(row['Roll (\u00b0)'] || 0),
        };

        if (!frameMap.has(time)) {
          frameMap.set(time, []);
        }
        frameMap.get(time)!.push(sensorData);
      }

      const parsedFrames: SensorFrame[] = [];
      for (const [timestamp, sensors] of frameMap) {
        if (sensors.length >= 8) {
          parsedFrames.push({ timestamp, sensors });
        }
      }

      parsedFrames.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      setFrames(parsedFrames);
      setIsLoading(false);
    } catch (err) {
      console.error('CSV parse error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    parseCSV();
  }, [parseCSV]);

  return { frames, isLoading, error };
}
