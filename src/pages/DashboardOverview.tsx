import { useDashboardData } from '@/hooks/useDashboardData';
import type { Stammdaten, Angebotserstellung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StammdatenDialog } from '@/components/dialogs/StammdatenDialog';
import { AngebotserstellungDialog } from '@/components/dialogs/AngebotserstellungDialog';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconFileText,
  IconUsers, IconPackage, IconUserCheck, IconSparkles,
  IconDatabase, IconClipboardList, IconChevronDown, IconChevronUp,
  IconExternalLink,
} from '@tabler/icons-react';

const APPGROUP_ID = '69f324024ceb5f814239325e';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    stammdaten, angebotserstellung,
    loading, error, fetchAll,
  } = useDashboardData();

  // --- Alle Hooks VOR frühen Returns ---
  const [stammdatenDialogOpen, setStammdatenDialogOpen] = useState(false);
  const [editStammdaten, setEditStammdaten] = useState<Stammdaten | null>(null);
  const [deleteStammdaten, setDeleteStammdaten] = useState<Stammdaten | null>(null);

  const [angebotDialogOpen, setAngebotDialogOpen] = useState(false);
  const [editAngebot, setEditAngebot] = useState<Angebotserstellung | null>(null);
  const [deleteAngebot, setDeleteAngebot] = useState<Angebotserstellung | null>(null);
  const [selectedAngebot, setSelectedAngebot] = useState<Angebotserstellung | null>(null);

  const [expandedStammdaten, setExpandedStammdaten] = useState<string | null>(null);

  const latestAngebote = useMemo(
    () => [...angebotserstellung].sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')),
    [angebotserstellung]
  );

  const stammdatenMit = useMemo(() => {
    const s = stammdaten[0];
    if (!s) return { kunden: 0, ansprechpartner: 0, artikel: 0 };
    const count = (csv?: string) => csv ? csv.split('\n').filter(l => l.trim()).length : 0;
    return {
      kunden: count(s.fields.kunden_csv),
      ansprechpartner: count(s.fields.ansprechpartner_csv),
      artikel: count(s.fields.artikel_csv),
    };
  }, [stammdaten]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleCreateStammdaten = async (fields: Stammdaten['fields']) => {
    try {
      await LivingAppsService.createStammdatenEntry(fields);
      fetchAll();
    } catch { /* errorbus:emit already dispatched by callApi */ }
  };
  const handleUpdateStammdaten = async (fields: Stammdaten['fields']) => {
    if (!editStammdaten) return;
    try {
      await LivingAppsService.updateStammdatenEntry(editStammdaten.record_id, fields);
      fetchAll();
      setEditStammdaten(null);
    } catch { /* errorbus:emit already dispatched by callApi */ }
  };
  const handleDeleteStammdaten = async () => {
    if (!deleteStammdaten) return;
    try {
      await LivingAppsService.deleteStammdatenEntry(deleteStammdaten.record_id);
      fetchAll();
      setDeleteStammdaten(null);
    } catch { /* errorbus:emit already dispatched by callApi */ }
  };

  const handleCreateAngebot = async (fields: Angebotserstellung['fields']) => {
    try {
      await LivingAppsService.createAngebotserstellungEntry(fields);
      fetchAll();
    } catch { /* errorbus:emit already dispatched by callApi */ }
  };
  const handleUpdateAngebot = async (fields: Angebotserstellung['fields']) => {
    if (!editAngebot) return;
    try {
      await LivingAppsService.updateAngebotserstellungEntry(editAngebot.record_id, fields);
      fetchAll();
      setEditAngebot(null);
    } catch { /* errorbus:emit already dispatched by callApi */ }
  };
  const handleDeleteAngebot = async () => {
    if (!deleteAngebot) return;
    try {
      await LivingAppsService.deleteAngebotserstellungEntry(deleteAngebot.record_id);
      if (selectedAngebot?.record_id === deleteAngebot.record_id) setSelectedAngebot(null);
      fetchAll();
      setDeleteAngebot(null);
    } catch { /* errorbus:emit already dispatched by callApi */ }
  };

  // Ergebnis-JSON parsen für lesbare Vorschau
  function parseErgebnis(json?: string): { parsed: Record<string, unknown> | null; raw: string } {
    if (!json) return { parsed: null, raw: '' };
    try {
      const parsed = JSON.parse(json);
      return { parsed: typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null, raw: json };
    } catch {
      return { parsed: null, raw: json };
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI-Zeile */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Stammdaten-Sets"
          value={String(stammdaten.length)}
          description="Datensätze hinterlegt"
          icon={<IconDatabase size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kunden"
          value={String(stammdatenMit.kunden)}
          description="CSV-Zeilen"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Angebote"
          value={String(angebotserstellung.length)}
          description="Erstellte Angebote"
          icon={<IconClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Artikel"
          value={String(stammdatenMit.artikel)}
          description="CSV-Zeilen"
          icon={<IconPackage size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Hauptbereich: 2-spaltig */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Linke Spalte: Stammdaten */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground text-lg">Stammdaten</h2>
              <p className="text-xs text-muted-foreground">Kunden-, Ansprechpartner- & Artikeldaten</p>
            </div>
            <Button
              size="sm"
              onClick={() => { setEditStammdaten(null); setStammdatenDialogOpen(true); }}
              className="shrink-0"
            >
              <IconPlus size={14} className="shrink-0 mr-1" />
              <span className="hidden sm:inline">Neu</span>
            </Button>
          </div>

          {stammdaten.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-muted/30 flex flex-col items-center justify-center py-12 gap-3">
              <IconDatabase size={40} className="text-muted-foreground" stroke={1.5} />
              <p className="text-sm text-muted-foreground text-center">Noch keine Stammdaten.<br />Lege dein erstes Set an.</p>
              <Button size="sm" variant="outline" onClick={() => setStammdatenDialogOpen(true)}>
                <IconPlus size={14} className="mr-1" /> Stammdaten anlegen
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {stammdaten.map(sd => {
                const isExpanded = expandedStammdaten === sd.record_id;
                const kundenZeilen = sd.fields.kunden_csv?.split('\n').filter(l => l.trim()) ?? [];
                const apZeilen = sd.fields.ansprechpartner_csv?.split('\n').filter(l => l.trim()) ?? [];
                const artikelZeilen = sd.fields.artikel_csv?.split('\n').filter(l => l.trim()) ?? [];

                return (
                  <div key={sd.record_id} className="rounded-2xl bg-card shadow-sm border overflow-hidden">
                    {/* Header */}
                    <div
                      className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/40 transition-colors"
                      onClick={() => setExpandedStammdaten(isExpanded ? null : sd.record_id)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap gap-2 items-center">
                          <span className="text-sm font-medium text-foreground truncate">Set #{sd.record_id.slice(-6)}</span>
                          <div className="flex gap-1.5 flex-wrap">
                            {kundenZeilen.length > 0 && (
                              <Badge variant="secondary" className="text-xs gap-1">
                                <IconUsers size={10} /> {kundenZeilen.length} Kunden
                              </Badge>
                            )}
                            {apZeilen.length > 0 && (
                              <Badge variant="secondary" className="text-xs gap-1">
                                <IconUserCheck size={10} /> {apZeilen.length} AP
                              </Badge>
                            )}
                            {artikelZeilen.length > 0 && (
                              <Badge variant="secondary" className="text-xs gap-1">
                                <IconPackage size={10} /> {artikelZeilen.length} Artikel
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                          onClick={e => { e.stopPropagation(); setEditStammdaten(sd); setStammdatenDialogOpen(true); }}
                          title="Bearbeiten"
                        >
                          <IconPencil size={14} className="text-muted-foreground" />
                        </button>
                        <button
                          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                          onClick={e => { e.stopPropagation(); setDeleteStammdaten(sd); }}
                          title="Löschen"
                        >
                          <IconTrash size={14} className="text-destructive/70" />
                        </button>
                        {isExpanded
                          ? <IconChevronUp size={14} className="text-muted-foreground" />
                          : <IconChevronDown size={14} className="text-muted-foreground" />
                        }
                      </div>
                    </div>

                    {/* Expanded Content */}
                    {isExpanded && (
                      <div className="border-t px-4 py-3 space-y-3 bg-muted/10">
                        {kundenZeilen.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1">
                              <IconUsers size={11} /> Kunden
                            </p>
                            <div className="space-y-1 max-h-32 overflow-y-auto">
                              {kundenZeilen.slice(0, 10).map((z, i) => (
                                <p key={i} className="text-xs text-foreground/80 truncate font-mono bg-background rounded px-2 py-0.5">{z}</p>
                              ))}
                              {kundenZeilen.length > 10 && (
                                <p className="text-xs text-muted-foreground pl-2">…und {kundenZeilen.length - 10} weitere</p>
                              )}
                            </div>
                          </div>
                        )}
                        {apZeilen.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1">
                              <IconUserCheck size={11} /> Ansprechpartner
                            </p>
                            <div className="space-y-1 max-h-28 overflow-y-auto">
                              {apZeilen.slice(0, 8).map((z, i) => (
                                <p key={i} className="text-xs text-foreground/80 truncate font-mono bg-background rounded px-2 py-0.5">{z}</p>
                              ))}
                              {apZeilen.length > 8 && (
                                <p className="text-xs text-muted-foreground pl-2">…und {apZeilen.length - 8} weitere</p>
                              )}
                            </div>
                          </div>
                        )}
                        {artikelZeilen.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1">
                              <IconPackage size={11} /> Artikel
                            </p>
                            <div className="space-y-1 max-h-28 overflow-y-auto">
                              {artikelZeilen.slice(0, 8).map((z, i) => (
                                <p key={i} className="text-xs text-foreground/80 truncate font-mono bg-background rounded px-2 py-0.5">{z}</p>
                              ))}
                              {artikelZeilen.length > 8 && (
                                <p className="text-xs text-muted-foreground pl-2">…und {artikelZeilen.length - 8} weitere</p>
                              )}
                            </div>
                          </div>
                        )}
                        {kundenZeilen.length === 0 && apZeilen.length === 0 && artikelZeilen.length === 0 && (
                          <p className="text-xs text-muted-foreground italic">Keine Daten in diesem Set.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rechte Spalte: Angebotserstellung */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground text-lg">Angebotserstellung</h2>
              <p className="text-xs text-muted-foreground">Anfragen hochladen & KI-Ergebnisse einsehen</p>
            </div>
            <Button
              size="sm"
              onClick={() => { setEditAngebot(null); setAngebotDialogOpen(true); }}
              className="shrink-0"
            >
              <IconSparkles size={14} className="shrink-0 mr-1" />
              <span className="hidden sm:inline">Neues Angebot</span>
            </Button>
          </div>

          {latestAngebote.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-muted/30 flex flex-col items-center justify-center py-16 gap-3">
              <IconFileText size={44} className="text-muted-foreground" stroke={1.5} />
              <p className="text-sm text-muted-foreground text-center">Noch keine Angebote.<br />Lade eine Anfrage-PDF hoch und lass die KI ein Angebot erstellen.</p>
              <Button size="sm" variant="outline" onClick={() => setAngebotDialogOpen(true)}>
                <IconSparkles size={14} className="mr-1" /> Erstes Angebot erstellen
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {latestAngebote.map(angebot => {
                const isSelected = selectedAngebot?.record_id === angebot.record_id;
                const { parsed, raw } = parseErgebnis(angebot.fields.ergebnis_json);
                const hatErgebnis = !!angebot.fields.ergebnis_json;
                const hatPdf = !!angebot.fields.anfrage_pdf;

                return (
                  <div
                    key={angebot.record_id}
                    className={`rounded-2xl border overflow-hidden transition-all duration-200 ${
                      isSelected
                        ? 'bg-primary/5 border-primary/30 shadow-md'
                        : 'bg-card shadow-sm hover:shadow-md hover:border-primary/20 cursor-pointer'
                    }`}
                  >
                    {/* Angebot Header */}
                    <div
                      className="flex items-center gap-3 px-4 py-3"
                      onClick={() => setSelectedAngebot(isSelected ? null : angebot)}
                    >
                      <div className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${
                        hatErgebnis ? 'bg-green-100 text-green-600' : hatPdf ? 'bg-amber-100 text-amber-600' : 'bg-muted text-muted-foreground'
                      }`}>
                        {hatErgebnis
                          ? <IconCheck size={16} />
                          : hatPdf
                            ? <IconSparkles size={16} />
                            : <IconFileText size={16} />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-foreground truncate">
                            Angebot #{angebot.record_id.slice(-6)}
                          </span>
                          {hatErgebnis ? (
                            <Badge className="text-xs bg-green-100 text-green-700 border-green-200 hover:bg-green-100">Ergebnis vorhanden</Badge>
                          ) : hatPdf ? (
                            <Badge variant="secondary" className="text-xs">PDF hochgeladen</Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs text-muted-foreground">Leer</Badge>
                          )}
                        </div>
                        {angebot.createdat && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {new Date(angebot.createdat).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {hatPdf && (
                          <a
                            href={angebot.fields.anfrage_pdf}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                            title="PDF öffnen"
                            onClick={e => e.stopPropagation()}
                          >
                            <IconExternalLink size={14} className="text-muted-foreground" />
                          </a>
                        )}
                        <button
                          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                          onClick={e => { e.stopPropagation(); setEditAngebot(angebot); setAngebotDialogOpen(true); }}
                          title="Bearbeiten"
                        >
                          <IconPencil size={14} className="text-muted-foreground" />
                        </button>
                        <button
                          className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                          onClick={e => { e.stopPropagation(); setDeleteAngebot(angebot); }}
                          title="Löschen"
                        >
                          <IconTrash size={14} className="text-destructive/70" />
                        </button>
                        {isSelected
                          ? <IconChevronUp size={14} className="text-muted-foreground" />
                          : <IconChevronDown size={14} className="text-muted-foreground" />
                        }
                      </div>
                    </div>

                    {/* Ergebnis-Detail */}
                    {isSelected && hatErgebnis && (
                      <div className="border-t px-4 py-4 bg-muted/10">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
                          <IconSparkles size={11} className="text-primary" /> KI-Ergebnis
                        </p>
                        {parsed ? (
                          <div className="space-y-2">
                            {Object.entries(parsed).map(([key, val]) => (
                              <div key={key} className="grid grid-cols-3 gap-2 text-sm">
                                <span className="text-muted-foreground font-medium truncate col-span-1 capitalize">
                                  {key.replace(/_/g, ' ')}
                                </span>
                                <span className="text-foreground col-span-2 break-words">
                                  {typeof val === 'object' ? JSON.stringify(val) : String(val ?? '—')}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <pre className="text-xs text-foreground/80 bg-background rounded-lg p-3 overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto font-mono">
                            {raw}
                          </pre>
                        )}
                      </div>
                    )}

                    {isSelected && !hatErgebnis && (
                      <div className="border-t px-4 py-4 bg-muted/10">
                        <p className="text-xs text-muted-foreground italic">
                          {hatPdf
                            ? 'PDF hochgeladen — kein Ergebnis-JSON hinterlegt. Bearbeite das Angebot, um ein Ergebnis zu ergänzen.'
                            : 'Kein Inhalt vorhanden. Bearbeite das Angebot um eine Anfrage-PDF hochzuladen.'}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-3"
                          onClick={() => { setEditAngebot(angebot); setAngebotDialogOpen(true); }}
                        >
                          <IconPencil size={13} className="mr-1" /> Bearbeiten
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Dialoge */}
      <StammdatenDialog
        open={stammdatenDialogOpen}
        onClose={() => { setStammdatenDialogOpen(false); setEditStammdaten(null); }}
        onSubmit={editStammdaten ? handleUpdateStammdaten : handleCreateStammdaten}
        defaultValues={editStammdaten?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Stammdaten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Stammdaten']}
      />

      <AngebotserstellungDialog
        open={angebotDialogOpen}
        onClose={() => { setAngebotDialogOpen(false); setEditAngebot(null); }}
        onSubmit={editAngebot ? handleUpdateAngebot : handleCreateAngebot}
        defaultValues={editAngebot?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Angebotserstellung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Angebotserstellung']}
      />

      <ConfirmDialog
        open={!!deleteStammdaten}
        title="Stammdaten löschen"
        description="Möchtest du diesen Stammdaten-Datensatz wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={handleDeleteStammdaten}
        onClose={() => setDeleteStammdaten(null)}
      />

      <ConfirmDialog
        open={!!deleteAngebot}
        title="Angebot löschen"
        description="Möchtest du dieses Angebot wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={handleDeleteAngebot}
        onClose={() => setDeleteAngebot(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
        <div className="lg:col-span-3 space-y-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          if (content.startsWith('[DONE]')) { setRepairDone(true); setRepairing(false); }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) setRepairFailed(true);
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte lade die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" /> Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Repariere...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte wende dich an den Support.</p>}
    </div>
  );
}
