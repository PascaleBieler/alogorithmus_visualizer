import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createRandom, randomInt } from '@/algorithms/data';
import { buildTree, height, insert, remove, searchPath, traverse, TRAVERSALS, type Traversal, type TreeNode } from '@/algorithms/tree';
import { PageHeader, Stat, StatusMessage } from '@/components/common';
import { PlayerControls } from '@/components/PlayerControls';
import { TreeView } from '@/components/views';
import { usePlayer } from '@/hooks/usePlayer';
import { algorithmName, useT } from '@/i18n';
import { useSettings } from '@/settings/SettingsProvider';

type Animation =
  | { kind: 'search'; key: number; path: number[]; found: boolean }
  | { kind: 'traversal'; traversal: Traversal; order: number[] };

function randomKeys(count: number): number[] {
  const random = createRandom();
  const keys = new Set<number>();
  while (keys.size < count) keys.add(randomInt(random, 1, 99));
  return [...keys];
}

/** Binary search tree playground with insert, delete, search and traversals. */
export function TreePage() {
  const t = useT();
  const { settings } = useSettings();
  const [root, setRoot] = useState<TreeNode | null>(() => buildTree(randomKeys(11)));
  const [input, setInput] = useState('');
  const [traversal, setTraversal] = useState<Traversal>('inorder-traversal');
  const [animation, setAnimation] = useState<Animation | null>(null);
  const [speed, setSpeed] = useState(Math.min(settings.speed, 4));
  const [message, setMessage] = useState('');

  const steps = animation ? (animation.kind === 'search' ? animation.path : animation.order) : [];
  const player = usePlayer(steps.length + 1, speed, animation);
  useEffect(() => {
    if (animation) player.play();
  }, [animation]);

  const shown = steps.slice(0, player.index);
  const current = shown.at(-1);
  const done = player.index >= steps.length;
  const found = animation?.kind === 'search' && animation.found && done ? animation.key : undefined;
  const nodeCount = useMemo(() => traverse(root, 'inorder-traversal').length, [root]);

  const readKey = (): number | null => {
    const key = Number(input);
    if (!Number.isInteger(key) || key < 1 || key > 999) {
      setMessage(t('trees.invalid'));
      return null;
    }
    return key;
  };

  const onInsert = (e: FormEvent) => {
    e.preventDefault();
    const key = readKey();
    if (key === null) return;
    const { path, found: exists } = searchPath(root, key);
    setRoot(insert(root, key));
    setAnimation({ kind: 'search', key, path: exists ? path : [...path, key], found: true });
    setMessage(exists ? t('trees.exists', { key }) : t('trees.inserted', { key }));
    setInput('');
  };

  const onSearch = () => {
    const key = readKey();
    if (key === null) return;
    const result = searchPath(root, key);
    setAnimation({ kind: 'search', key, ...result });
    setMessage(t(result.found ? 'trees.found' : 'trees.notFound', { key, steps: result.path.length }));
  };

  const onDelete = () => {
    const key = readKey();
    if (key === null) return;
    const exists = searchPath(root, key).found;
    setRoot(remove(root, key));
    setAnimation(null);
    setMessage(exists ? t('trees.deleted', { key }) : t('trees.notFound', { key, steps: 0 }));
  };

  return (
    <>
      <PageHeader title={t('trees.title')} intro={t('trees.intro')} />
      <section className="panel controls">
        <form className="inline-form" onSubmit={onInsert}>
          <label>
            {t('trees.key')}
            <input type="number" min={1} max={999} value={input} onChange={(e) => setInput(e.target.value)} />
          </label>
          <button type="submit" className="button button-primary">{t('trees.insert')}</button>
          <button type="button" className="button" onClick={onSearch}>{t('trees.search')}</button>
          <button type="button" className="button" onClick={onDelete}>{t('common.delete')}</button>
        </form>
        <div className="inline-form">
          <label>
            {t('trees.traversal')}
            <select value={traversal} onChange={(e) => setTraversal(e.target.value as Traversal)}>
              {TRAVERSALS.map((tr) => <option key={tr} value={tr}>{algorithmName(t, tr)}</option>)}
            </select>
          </label>
          <button type="button" className="button" onClick={() => setAnimation({ kind: 'traversal', traversal, order: traverse(root, traversal) })}>
            ▶ {t('trees.run')}
          </button>
          <button type="button" className="button button-ghost" onClick={() => { setRoot(buildTree(randomKeys(11))); setAnimation(null); }}>
            ↻ {t('trees.random')}
          </button>
          <button type="button" className="button button-ghost" onClick={() => { setRoot(null); setAnimation(null); }}>{t('common.clear')}</button>
        </div>
      </section>

      <section className="panel stage">
        <TreeView root={root} highlight={current} visited={shown} found={found} />
        {message && <StatusMessage>{message}</StatusMessage>}
        {animation && <PlayerControls player={player} length={steps.length + 1} speed={speed} onSpeedChange={setSpeed} />}
        <div className="stats">
          <Stat label={t('trees.nodes')} value={nodeCount} />
          <Stat label={t('trees.height')} value={height(root)} />
          <Stat label={t('trees.output')} value={shown.join(', ') || '–'} />
        </div>
      </section>
    </>
  );
}
