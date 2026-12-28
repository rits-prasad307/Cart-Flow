import { useStoreSettings } from '../../context/StoreSettingsContext';

export function AnnouncementBar() {
  const { settings } = useStoreSettings();
  if (!settings?.announcementText) return null;

  return (
    <div className="bg-charcoal px-4 py-2 text-center text-[11px] font-medium tracking-[0.12em] text-ivory/95 uppercase">
      <p className="truncate sm:whitespace-normal">{settings.announcementText}</p>
    </div>
  );
}
