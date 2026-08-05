import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Angebotserstellung, Stammdaten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { DashboardSkeleton, DashboardError } from '@/components/DashboardStates';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { HeroBanner } from '@/components/HeroBanner';
import {
  useRecordOverlayStack,
  RecordOverlayHost,
  RecordHeader,
  RecordAttachments,
} from '@/components/widgets/RecordView';
import { AngebotserstellungDetails } from '@/components/details/AngebotserstellungDetails';
import { StammdatenDetails } from '@/components/details/StammdatenDetails';
import { AngebotserstellungDialog } from '@/components/dialogs/AngebotserstellungDialog';
import type { AngebotserstellungDialogDefaults } from '@/components/dialogs/AngebotserstellungDialog';
import { StammdatenDialog } from '@/components/dialogs/StammdatenDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { useClock, gruss, undoToast } from '@/lib/polish';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  IconPlus,
  IconFileText,
  IconDatabase,
  IconTrash,
  IconPencil,
  IconAlertTriangle,
  IconCheck,
  IconUpload,
} from '@tabler/icons-react';

type OverlayItem =
  | { type: 'angebot'; record: Angebotserstellung }
  | { type: 'stammdaten'; record: Stammdaten };

export default function DashboardOverview() {
  const {
    angebotserstellung, stammdaten,
    loading, error, fetchAll,
  } = useDashboardData();

  const clock = useClock();
  const overlay = useRecordOverlayStack<OverlayItem>();

  const [angebotDialogOpen, setAngebotDialogOpen] = useState(false);
  const [angebotDefaults, setAngebotDefaults] = useState<AngebotserstellungDialogDefaults | undefined>(undefined);
  const [editingAngebot, setEditingAngebot] = useState<Angebotserstellung | null>(null);

  const [stammdatenDialogOpen, setStammdatenDialogOpen] = useState(false);
  const [editingStammdaten, setEditingStammdaten] = useState<Stammdaten | null>(null);

  const [deleteAngebot, setDeleteAngebot] = useState<Angebotserstellung | null>(null);
  const [deleteStammdaten, setDeleteStammdaten] = useState<Stammdaten | null>(null);

  // KPI derivations
  const angebotenMitDokument = useMemo(
    () => angebotserstellung.filter(a => !!a.fields.dokument),
    [angebotserstellung]
  );
  const angebotenOhneDokument = useMemo(
    () => angebotserstellung.filter(a => !a.fields.dokument),
    [angebotserstellung]
  );
  const stammdatenVollstaendig = useMemo(
    () => stammdaten.filter(s => !!s.fields.kunden_csv && !!s.fields.ansprechpartner_csv && !!s.fields.artikel_csv),
    [stammdaten]
  );

  // Recent offers sorted by creation date
  const recenteAngebote = useMemo(
    () => [...angebotserstellung].sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')).slice(0, 8),
    [angebotserstellung]
  );

  // Master data entries with missing required fields
  const unvollstaendigeStammdaten = useMemo(
    () => stammdaten.filter(s => !s.fields.kunden_csv || !s.fields.ansprechpartner_csv || !s.fields.artikel_csv),
    [stammdaten]
  );

  const openCreateAngebot = useCallback(() => {
    setEditingAngebot(null);
    setAngebotDefaults(undefined);
    setAngebotDialogOpen(true);
  }, []);

  const openEditAngebot = useCallback((record: Angebotserstellung) => {
    setEditingAngebot(record);
    setAngebotDefaults(record.fields);
    setAngebotDialogOpen(true);
  }, []);

  const openCreateStammdaten = useCallback(() => {
    setEditingStammdaten(null);
    setStammdatenDialogOpen(true);
  }, []);

  const openEditStammdaten = useCallback((record: Stammdaten) => {
    setEditingStammdaten(record);
    setStammdatenDialogOpen(true);
  }, []);

  const handleDeleteAngebot = useCallback(async () => {
    if (!deleteAngebot) return;
    const snapshot = [...angebotserstellung];
    setDeleteAngebot(null);
    await LivingAppsService.deleteAngebotserstellungEntry(deleteAngebot.record_id);
    undoToast('Angebot gelöscht', async () => {
      await fetchAll();
    });
    fetchAll();
  }, [deleteAngebot, angebotserstellung, fetchAll]);

  const handleDeleteStammdaten = useCallback(async () => {
    if (!deleteStammdaten) return;
    setDeleteStammdaten(null);
    await LivingAppsService.deleteStammdatenEntry(deleteStammdaten.record_id);
    undoToast('Stammdaten gelöscht', async () => {
      await fetchAll();
    });
    fetchAll();
  }, [deleteStammdaten, fetchAll]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  // Context line for greeting
  const neuesteAngebotName = recenteAngebote[0]?.fields.dokumentname ?? null;
  const contextLine = angebotserstellung.length === 0
    ? 'Erstelle dein erstes Angebot und lade Stammdaten hoch.'
    : neuesteAngebotName
      ? `Zuletzt bearbeitet: ${neuesteAngebotName}.`
      : `${angebotserstellung.length} Angebote verwaltet, ${stammdaten.length} Stammdatensätze vorhanden.`;

  const hasUnvollstaendig = unvollstaendigeStammdaten.length > 0;

  return (
    <>
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{gruss(clock)}</h1>
            <p className="text-muted-foreground mt-1">{contextLine}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={openCreateAngebot} size="sm">
              <IconPlus size={16} className="shrink-0 mr-1" />
              Neues Angebot
            </Button>
            <Button onClick={openCreateStammdaten} variant="outline" size="sm">
              <IconUpload size={16} className="shrink-0 mr-1" />
              Stammdaten laden
            </Button>
          </div>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        hero={hasUnvollstaendig ? (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={{ label: 'Stammdaten vervollständigen', onClick: () => openEditStammdaten(unvollstaendigeStammdaten[0]) }}
          >
            <b>{unvollstaendigeStammdaten.length} Stammdatensatz{unvollstaendigeStammdaten.length > 1 ? 'sätze' : ''}</b> {unvollstaendigeStammdaten.length > 1 ? 'haben' : 'hat'} fehlende Pflichtfelder — Angebote können ohne vollständige Stammdaten nicht erstellt werden.
          </HeroBanner>
        ) : undefined}
        kpis={
          <StatStrip>
            <StatStripItem
              title="Alle Angebote"
              value={angebotserstellung.length}
              icon={<IconFileText size={16} />}
              tone="default"
            />
            <StatStripItem
              title="Mit Dokument"
              value={angebotenMitDokument.length}
              icon={<IconCheck size={16} />}
              tone={angebotenMitDokument.length > 0 ? 'success' : 'default'}
            />
            <StatStripItem
              title="Ohne Dokument"
              value={angebotenOhneDokument.length}
              icon={<IconAlertTriangle size={16} />}
              tone={angebotenOhneDokument.length > 0 ? 'warning' : 'default'}
            />
            <StatStripItem
              title="Stammdatensätze"
              value={stammdaten.length}
              icon={<IconDatabase size={16} />}
              tone="default"
            />
            <StatStripItem
              title="Vollständige Stammdaten"
              value={stammdatenVollstaendig.length}
              icon={<IconCheck size={16} />}
              tone={stammdatenVollstaendig.length === stammdaten.length && stammdaten.length > 0 ? 'success' : 'default'}
            />
          </StatStrip>
        }
        primary={
          angebotserstellung.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-center rounded-xl border border-dashed border-border bg-muted/30">
              <IconFileText size={48} className="text-muted-foreground" stroke={1.5} />
              <div>
                <p className="font-semibold text-foreground">Noch keine Angebote vorhanden</p>
                <p className="text-sm text-muted-foreground mt-1">Erstelle dein erstes Angebot und lade ein Dokument hoch.</p>
              </div>
              <Button onClick={openCreateAngebot}>
                <IconPlus size={16} className="mr-1" />
                Erstes Angebot erstellen
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h2 className="font-medium text-foreground">Angebote</h2>
                <Button size="sm" variant="ghost" onClick={openCreateAngebot}>
                  <IconPlus size={15} className="mr-1" />
                  Neu
                </Button>
              </div>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-4 py-2 font-medium text-muted-foreground">Dokumentname</th>
                      <th className="text-left px-4 py-2 font-medium text-muted-foreground">Erstellt</th>
                      <th className="text-left px-4 py-2 font-medium text-muted-foreground">Dokument</th>
                      <th className="text-right px-4 py-2 font-medium text-muted-foreground">Aktionen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recenteAngebote.map(angebot => (
                      <tr
                        key={angebot.record_id}
                        className="border-b border-border last:border-0 hover:bg-muted/20 cursor-pointer"
                        onClick={() => overlay.replace({ type: 'angebot', record: angebot })}
                      >
                        <td className="px-4 py-3">
                          <span className="font-medium text-foreground truncate max-w-[200px] block">
                            {angebot.fields.dokumentname ?? <span className="text-muted-foreground italic">Ohne Name</span>}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                          {formatDate(angebot.createdat)}
                        </td>
                        <td className="px-4 py-3">
                          {angebot.fields.dokument ? (
                            <Badge variant="outline" className="text-success border-success/30 bg-success/10">
                              <IconCheck size={11} className="mr-1" />
                              Vorhanden
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-warning border-warning/30 bg-warning/10">
                              Fehlend
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              onClick={e => { e.stopPropagation(); openEditAngebot(angebot); }}
                              title="Bearbeiten"
                            >
                              <IconPencil size={14} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                              onClick={e => { e.stopPropagation(); setDeleteAngebot(angebot); }}
                              title="Löschen"
                            >
                              <IconTrash size={14} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-border">
                {recenteAngebote.map(angebot => (
                  <div
                    key={angebot.record_id}
                    className="px-4 py-3 flex items-start justify-between gap-3 cursor-pointer active:bg-muted/20"
                    onClick={() => overlay.replace({ type: 'angebot', record: angebot })}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">
                        {angebot.fields.dokumentname ?? <span className="text-muted-foreground italic">Ohne Name</span>}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(angebot.createdat)} ·{' '}
                        {angebot.fields.dokument ? (
                          <span className="text-success">Dokument vorhanden</span>
                        ) : (
                          <span className="text-warning">Kein Dokument</span>
                        )}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={e => { e.stopPropagation(); openEditAngebot(angebot); }}
                      >
                        <IconPencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        onClick={e => { e.stopPropagation(); setDeleteAngebot(angebot); }}
                      >
                        <IconTrash size={14} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {angebotserstellung.length > 8 && (
                <div className="px-4 py-2 text-sm text-muted-foreground border-t border-border">
                  +{angebotserstellung.length - 8} weitere Angebote
                </div>
              )}
            </div>
          )
        }
        aside={
          <>
            <WorkList
              title="Stammdaten"
              items={stammdaten.slice(0, 6).map(s => ({
                id: s.record_id,
                title: s.fields.kunden_csv
                  ? `${(s.fields.kunden_csv.split('\n').length - 1)} Kunden`
                  : 'Keine Kundendaten',
                secondLine: (
                  <span className="text-muted-foreground text-xs">
                    {[
                      s.fields.kunden_csv && 'Kunden',
                      s.fields.ansprechpartner_csv && 'Ansprechpartner',
                      s.fields.artikel_csv && 'Artikel',
                      s.fields.lieferanschriften_csv && 'Lieferanschriften',
                    ].filter(Boolean).join(', ') || <span className="text-warning">Keine Daten</span>}
                  </span>
                ),
                action: { label: 'Bearbeiten', onClick: () => openEditStammdaten(s) },
              }))}
              onItemClick={id => {
                const found = stammdaten.find(s => s.record_id === id);
                if (found) overlay.replace({ type: 'stammdaten', record: found });
              }}
              empty={{
                text: 'Noch keine Stammdaten vorhanden',
                action: { label: 'Stammdaten laden', onClick: openCreateStammdaten },
              }}
            />
            <WorkList
              title="Unvollständige Stammdaten"
              items={unvollstaendigeStammdaten.slice(0, 5).map(s => ({
                id: s.record_id,
                title: s.fields.kunden_csv
                  ? `Datensatz vom ${formatDate(s.createdat)}`
                  : `Neu vom ${formatDate(s.createdat)}`,
                secondLine: (
                  <span className="text-warning text-xs">
                    Fehlend:{' '}
                    {[
                      !s.fields.kunden_csv && 'Kundendaten',
                      !s.fields.ansprechpartner_csv && 'Ansprechpartner',
                      !s.fields.artikel_csv && 'Artikeldaten',
                    ].filter(Boolean).join(', ')}
                  </span>
                ),
                action: { label: 'Ergänzen', onClick: () => openEditStammdaten(s) },
              }))}
              onItemClick={id => {
                const found = stammdaten.find(s => s.record_id === id);
                if (found) overlay.replace({ type: 'stammdaten', record: found });
              }}
              empty={{
                text: 'Alle Stammdaten vollständig — gut gemacht!',
              }}
            />
          </>
        }
      />

      {/* Dialogs */}
      <AngebotserstellungDialog
        open={angebotDialogOpen}
        onClose={() => setAngebotDialogOpen(false)}
        onSubmit={async fields => {
          if (editingAngebot) {
            await LivingAppsService.updateAngebotserstellungEntry(editingAngebot.record_id, fields);
            undoToast('Angebot aktualisiert');
          } else {
            await LivingAppsService.createAngebotserstellungEntry(fields);
            undoToast('Angebot erstellt');
          }
          fetchAll();
        }}
        defaultValues={angebotDefaults}
        recordId={editingAngebot?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Angebotserstellung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Angebotserstellung']}
      />

      <StammdatenDialog
        open={stammdatenDialogOpen}
        onClose={() => setStammdatenDialogOpen(false)}
        onSubmit={async fields => {
          if (editingStammdaten) {
            await LivingAppsService.updateStammdatenEntry(editingStammdaten.record_id, fields);
            undoToast('Stammdaten aktualisiert');
          } else {
            await LivingAppsService.createStammdatenEntry(fields);
            undoToast('Stammdaten erstellt');
          }
          fetchAll();
        }}
        defaultValues={editingStammdaten?.fields}
        recordId={editingStammdaten?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Stammdaten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Stammdaten']}
      />

      <ConfirmDialog
        open={!!deleteAngebot}
        title="Angebot löschen"
        description={`Angebot "${deleteAngebot?.fields.dokumentname ?? 'ohne Name'}" wirklich löschen?`}
        onConfirm={handleDeleteAngebot}
        onClose={() => setDeleteAngebot(null)}
      />

      <ConfirmDialog
        open={!!deleteStammdaten}
        title="Stammdaten löschen"
        description="Diesen Stammdatensatz wirklich löschen?"
        onConfirm={handleDeleteStammdaten}
        onClose={() => setDeleteStammdaten(null)}
      />

      {/* Record overlay stack */}
      <RecordOverlayHost
        overlay={overlay}
        render={top => {
          if (top.type === 'angebot') {
            return (
              <>
                <RecordHeader
                  title={top.record.fields.dokumentname ?? 'Angebot ohne Name'}
                  subtitle={`Erstellt am ${formatDate(top.record.createdat)}`}
                  badges={
                    top.record.fields.dokument ? (
                      <Badge variant="outline" className="text-success border-success/30 bg-success/10 text-xs">
                        <IconCheck size={11} className="mr-1" />
                        Dokument vorhanden
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-warning border-warning/30 bg-warning/10 text-xs">
                        Kein Dokument
                      </Badge>
                    )
                  }
                />
                <AngebotserstellungDetails record={top.record} />
              </>
            );
          }
          if (top.type === 'stammdaten') {
            return (
              <>
                <RecordHeader
                  title={`Stammdaten vom ${formatDate(top.record.createdat)}`}
                  subtitle={[
                    top.record.fields.kunden_csv && 'Kunden',
                    top.record.fields.ansprechpartner_csv && 'Ansprechpartner',
                    top.record.fields.artikel_csv && 'Artikel',
                    top.record.fields.lieferanschriften_csv && 'Lieferanschriften',
                  ].filter(Boolean).join(', ') || 'Keine Daten vorhanden'}
                />
                <StammdatenDetails record={top.record} />
              </>
            );
          }
          return null;
        }}
        onEdit={top => {
          if (top.type === 'angebot') {
            overlay.close();
            openEditAngebot(top.record);
          } else if (top.type === 'stammdaten') {
            overlay.close();
            openEditStammdaten(top.record);
          }
        }}
      />
    </>
  );
}
