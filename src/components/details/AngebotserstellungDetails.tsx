import type { Angebotserstellung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';

export interface AngebotserstellungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Angebotserstellung;
}

export function AngebotserstellungDetails({
  record,
}: AngebotserstellungDetailsProps) {
  return (
    <>
      <RecordSection title="Details" cols={2}>
        <RecordField label="Ergebnis-JSON" value={record.fields.ergebnis_json} format="longtext" className="md:col-span-2" />
        <RecordField label="Dokument" className="md:col-span-2">
          {record.fields.dokument ? (
            <MediaThumbnail src={record.fields.dokument as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label="Dokumentname" value={record.fields.dokumentname} format="text" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ANGEBOTSERSTELLUNG} recordId={record.record_id} />
    </>
  );
}
