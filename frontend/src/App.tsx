import Shortener from './components/Shortener';

const App = () => (
  <main className="min-h-screen bg-stone-50 text-stone-900 flex flex-col">
    <div className="w-full max-w-xl mx-auto px-6 flex-1 flex flex-col justify-center py-16">
      <h1 className="text-4xl font-semibold tracking-tight">SnapLink</h1>
      <p className="mt-2 mb-8 text-stone-600">Paste a long link, get a short one.</p>
      <Shortener />
    </div>
    <footer className="py-6 text-center text-sm text-stone-500">
      <a className="underline underline-offset-4 hover:text-stone-900" href="https://github.com/rishiyadav11/snaplink">
        Source on GitHub
      </a>
    </footer>
  </main>
);

export default App;
