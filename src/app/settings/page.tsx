export default function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      <p className="text-foreground/70">
        LiteTube keeps things minimal. Right now there are no server-side account settings to
        configure.
      </p>
      <p className="text-foreground/70">
        Favorites are stored locally in your browser, and the app uses your configured YouTube API
        key on the server.
      </p>
    </div>
  );
}
