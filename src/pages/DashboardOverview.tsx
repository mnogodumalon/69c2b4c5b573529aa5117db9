import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Schadensmeldung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { SchadensmeldungDialog } from '@/components/dialogs/SchadensmeldungDialog';
import { SchadensmeldungViewDialog } from '@/components/dialogs/SchadensmeldungViewDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle,
  IconPlus,
  IconPencil,
  IconTrash,
  IconSearch,
  IconMapPin,
  IconCalendar,
  IconAlertTriangle,
  IconList,
  IconRefresh,
} from '@tabler/icons-react';

const SEVERITY_CONFIG = {
  hoch: {
    label: 'Hoch',
    description: 'Gefahr für Verkehrsteilnehmer',
    bgHeader: 'bg-red-50 border-red-200',
    badge: 'bg-red-100 text-red-700 border-red-200',
    dot: 'bg-red-500',
    border: 'border-l-red-500',
  },
  mittel: {
    label: 'Mittel',
    description: 'Beeinträchtigung des Verkehrs',
    bgHeader: 'bg-amber-50 border-amber-200',
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
    border: 'border-l-amber-500',
  },
  gering: {
    label: 'Gering',
    description: 'Keine unmittelbare Gefahr',
    bgHeader: 'bg-emerald-50 border-emerald-200',
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    border: 'border-l-emerald-500',
  },
  unbekannt: {
    label: 'Unbekannt',
    description: 'Schweregrad nicht angegeben',
    bgHeader: 'bg-gray-50 border-gray-200',
    badge: 'bg-gray-100 text-gray-600 border-gray-200',
    dot: 'bg-gray-400',
    border: 'border-l-gray-400',
  },
} as const;

type SeverityKey = keyof typeof SEVERITY_CONFIG;

function getSeverityKey(record: Schadensmeldung): SeverityKey {
  const key = record.fields.schweregrad?.key;
  if (key === 'hoch' || key === 'mittel' || key === 'gering') return key;
  return 'unbekannt';
}

export default function DashboardOverview() {
  const { schadensmeldung, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Schadensmeldung | null>(null);
  const [viewRecord, setViewRecord] = useState<Schadensmeldung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Schadensmeldung | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return schadensmeldung;
    const q = search.toLowerCase();
    return schadensmeldung.filter(r => {
      const f = r.fields;
      return (
        [f.strasse, f.hausnummer, f.ort, f.postleitzahl, f.vorname, f.nachname, f.beschreibung]
          .some(v => v?.toLowerCase().includes(q)) ||
        f.schadensart?.label?.toLowerCase().includes(q) ||
        f.schweregrad?.label?.toLowerCase().includes(q)
      );
    });
  }, [schadensmeldung, search]);

  const grouped = useMemo(() => {
    const groups: Record<SeverityKey, Schadensmeldung[]> = {
      hoch: [],
      mittel: [],
      gering: [],
      unbekannt: [],
    };
    for (const r of filtered) {
      groups[getSeverityKey(r)].push(r);
    }
    // Sort each group: newest first
    for (const key of Object.keys(groups) as SeverityKey[]) {
      groups[key].sort((a, b) => {
        const da = a.fields.meldedatum ?? a.createdat;
        const db = b.fields.meldedatum ?? b.createdat;
        return db.localeCompare(da);
      });
    }
    return groups;
  }, [filtered]);

  const total = schadensmeldung.length;
  const countHoch = useMemo(() => schadensmeldung.filter(r => r.fields.schweregrad?.key === 'hoch').length, [schadensmeldung]);
  const countOhne = useMemo(() => schadensmeldung.filter(r => !r.fields.schweregrad).length, [schadensmeldung]);
  const countHeute = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return schadensmeldung.filter(r => (r.fields.meldedatum ?? r.createdat ?? '').slice(0, 10) === today).length;
  }, [schadensmeldung]);

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteSchadensmeldungEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  }

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const severityOrder: SeverityKey[] = ['hoch', 'mittel', 'gering', 'unbekannt'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Schadensmeldungen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{total} Meldungen insgesamt</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="shrink-0 w-full sm:w-auto">
          <IconPlus size={16} className="mr-2 shrink-0" />
          Neue Meldung
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(total)}
          description="Alle Meldungen"
          icon={<IconList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kritisch"
          value={String(countHoch)}
          description="Hoher Schweregrad"
          icon={<IconAlertTriangle size={18} className="text-red-500" />}
        />
        <StatCard
          title="Heute"
          value={String(countHeute)}
          description="Neue Meldungen"
          icon={<IconCalendar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Ohne Schweregrad"
          value={String(countOhne)}
          description="Nicht klassifiziert"
          icon={<IconAlertCircle size={18} className="text-amber-500" />}
        />
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Suchen nach Ort, Schadensart, Melder..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Kanban board */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
          <IconMapPin size={48} stroke={1.5} />
          <p className="font-medium">Keine Meldungen gefunden</p>
          {search && <p className="text-sm">Suchbegriff anpassen oder <button className="underline" onClick={() => setSearch('')}>zurücksetzen</button></p>}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {severityOrder.map(severityKey => {
            const config = SEVERITY_CONFIG[severityKey];
            const records = grouped[severityKey];
            return (
              <div key={severityKey} className="flex flex-col gap-2 min-w-0">
                {/* Column header */}
                <div className={`flex items-center justify-between px-3 py-2 rounded-xl border ${config.bgHeader}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${config.dot}`} />
                    <span className="font-semibold text-sm truncate">{config.label}</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${config.badge}`}>
                    {records.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="flex flex-col gap-2">
                  {records.map(record => (
                    <ReportCard
                      key={record.record_id}
                      record={record}
                      severityKey={severityKey}
                      onView={() => setViewRecord(record)}
                      onEdit={() => setEditRecord(record)}
                      onDelete={() => setDeleteTarget(record)}
                    />
                  ))}

                  {records.length === 0 && (
                    <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center">
                      <p className="text-xs text-muted-foreground">Keine Meldungen</p>
                    </div>
                  )}

                  {/* Add new in this column */}
                  <button
                    onClick={() => setCreateOpen(true)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2.5 text-xs text-muted-foreground hover:bg-muted/40 hover:text-foreground transition-colors"
                  >
                    <IconPlus size={14} />
                    Meldung erfassen
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <SchadensmeldungDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (fields) => {
          await LivingAppsService.createSchadensmeldungEntry(fields);
          fetchAll();
        }}
        enablePhotoScan={AI_PHOTO_SCAN['Schadensmeldung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Schadensmeldung']}
      />

      {editRecord && (
        <SchadensmeldungDialog
          open={!!editRecord}
          onClose={() => setEditRecord(null)}
          onSubmit={async (fields) => {
            await LivingAppsService.updateSchadensmeldungEntry(editRecord.record_id, fields);
            setEditRecord(null);
            fetchAll();
          }}
          defaultValues={editRecord.fields}
          enablePhotoScan={AI_PHOTO_SCAN['Schadensmeldung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Schadensmeldung']}
        />
      )}

      {viewRecord && (
        <SchadensmeldungViewDialog
          open={!!viewRecord}
          onClose={() => setViewRecord(null)}
          record={viewRecord}
          onEdit={(r) => { setViewRecord(null); setEditRecord(r); }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Meldung löschen"
        description={`Soll die Meldung von ${deleteTarget?.fields.vorname ?? ''} ${deleteTarget?.fields.nachname ?? ''} wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

interface ReportCardProps {
  record: Schadensmeldung;
  severityKey: SeverityKey;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function ReportCard({ record, severityKey, onView, onEdit, onDelete }: ReportCardProps) {
  const config = SEVERITY_CONFIG[severityKey];
  const f = record.fields;

  const address = [f.strasse, f.hausnummer].filter(Boolean).join(' ');
  const city = [f.postleitzahl, f.ort].filter(Boolean).join(' ');
  const reporter = [f.vorname, f.nachname].filter(Boolean).join(' ');

  return (
    <div
      className={`group bg-card rounded-xl border border-l-4 ${config.border} border-border shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden`}
      onClick={onView}
    >
      {/* Photo strip */}
      {f.fotos && (
        <div className="h-28 overflow-hidden bg-muted">
          <img
            src={f.fotos}
            alt="Schadensfoto"
            className="w-full h-full object-cover"
            onError={e => { (e.target as HTMLImageElement).parentElement!.style.display = 'none'; }}
          />
        </div>
      )}

      <div className="p-3 space-y-2">
        {/* Damage type badge */}
        {f.schadensart && (
          <Badge variant="secondary" className="text-xs max-w-full truncate block w-fit">
            {f.schadensart.label}
          </Badge>
        )}

        {/* Address */}
        {(address || city) && (
          <div className="flex items-start gap-1.5 min-w-0">
            <IconMapPin size={13} className="shrink-0 text-muted-foreground mt-0.5" />
            <div className="min-w-0">
              {address && <p className="text-sm font-medium truncate">{address}</p>}
              {city && <p className="text-xs text-muted-foreground truncate">{city}</p>}
            </div>
          </div>
        )}

        {/* Description */}
        {f.beschreibung && (
          <p className="text-xs text-muted-foreground line-clamp-2">{f.beschreibung}</p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/50">
          <div className="min-w-0 flex-1">
            {reporter && (
              <p className="text-xs text-muted-foreground truncate">{reporter}</p>
            )}
            <p className="text-xs text-muted-foreground">
              {f.meldedatum ? formatDate(f.meldedatum) : formatDate(record.createdat)}
            </p>
          </div>

          {/* Action buttons — always visible */}
          <div className="flex gap-1 shrink-0">
            <button
              onClick={e => { e.stopPropagation(); onEdit(); }}
              className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
              title="Bearbeiten"
            >
              <IconPencil size={14} />
            </button>
            <button
              onClick={e => { e.stopPropagation(); onDelete(); }}
              className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
              title="Löschen"
            >
              <IconTrash size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-10 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <IconRefresh size={14} className="mr-2" />
        Erneut versuchen
      </Button>
    </div>
  );
}
