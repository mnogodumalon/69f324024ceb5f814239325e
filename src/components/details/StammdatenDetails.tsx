import type { Stammdaten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';

export interface StammdatenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Stammdaten;
}

export function StammdatenDetails({
  record,
}: StammdatenDetailsProps) {
  return (
    <>
      <RecordSection title="Details" cols={2}>
        <RecordField label="Kundendaten-CSV" value={record.fields.kunden_csv} format="longtext" className="md:col-span-2" />
        <RecordField label="Ansprechpartnerdaten-CSV" value={record.fields.ansprechpartner_csv} format="longtext" className="md:col-span-2" />
        <RecordField label="Artikeldaten-CSV" value={record.fields.artikel_csv} format="longtext" className="md:col-span-2" />
        <RecordField label="Lieferanschriften-CSV" value={record.fields.lieferanschriften_csv} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.STAMMDATEN} recordId={record.record_id} />
    </>
  );
}
