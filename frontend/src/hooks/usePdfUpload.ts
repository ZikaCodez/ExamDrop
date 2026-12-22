import { useState } from 'react';
import { toast } from 'sonner';
import type { ParsedSchedule } from '@/types/exam';
import { parseSchedulePdf } from '@/lib/pdf-parser/spatialExtractor';
import { useTimetableStore } from '@/store/useTimetableStore';

export function usePdfUpload() {
  const [isExtracting, setIsExtracting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [detail, setDetail] = useState('');
  const setSchedule = useTimetableStore((s) => s.setSchedule);

  const uploadPdf = async (file: File): Promise<ParsedSchedule | null> => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please upload a valid .pdf exam schedule file.');
      return null;
    }

    setIsExtracting(true);
    setProgress(8);
    setDetail(`Reading ${file.name}…`);

    try {
      const parsed = await parseSchedulePdf(file, (nextDetail, pct) => {
        setDetail(nextDetail);
        setProgress(pct);
      });

      if (parsed.exams.length === 0) {
        toast.warning(
          'Could not detect exam rows in this PDF. Make sure it is a valid exam schedule table.'
        );
        return null;
      }

      setProgress(100);
      setSchedule(parsed);
      toast.success(`Extracted ${parsed.exams.length} subjects from ${file.name}`);
      return parsed;
    } catch (err) {
      console.error(err);
      toast.error('Failed to extract timetable from this PDF. Please verify the file and try again.');
      return null;
    } finally {
      setIsExtracting(false);
    }
  };

  return { isExtracting, progress, detail, uploadPdf };
}