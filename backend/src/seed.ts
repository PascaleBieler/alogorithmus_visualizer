export type Category = 'sorting' | 'searching' | 'pathfinding' | 'graph' | 'tree';

export interface AlgorithmSeed {
  id: string;
  name: string;
  category: Category;
  timeBest: string;
  timeAverage: string;
  timeWorst: string;
  space: string;
  stable: boolean | null;
  inPlace: boolean | null;
  year: number | null;
  descriptionEn: string;
  descriptionDe: string;
}

export const CATEGORIES: Category[] = ['sorting', 'searching', 'pathfinding', 'graph', 'tree'];

export const ALGORITHMS: AlgorithmSeed[] = [
  {
    id: 'bubble-sort', name: 'Bubble Sort', category: 'sorting',
    timeBest: 'O(n)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(1)', stable: true, inPlace: true, year: 1956,
    descriptionEn: 'Repeatedly steps through the list and swaps adjacent elements that are in the wrong order. Large values "bubble" to the end.',
    descriptionDe: 'Durchläuft die Liste wiederholt und vertauscht benachbarte Elemente in falscher Reihenfolge. Große Werte „blubbern“ ans Ende.',
  },
  {
    id: 'selection-sort', name: 'Selection Sort', category: 'sorting',
    timeBest: 'O(n²)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(1)', stable: false, inPlace: true, year: null,
    descriptionEn: 'Finds the smallest remaining element and moves it to the front of the unsorted part.',
    descriptionDe: 'Sucht das kleinste verbleibende Element und setzt es an den Anfang des unsortierten Bereichs.',
  },
  {
    id: 'insertion-sort', name: 'Insertion Sort', category: 'sorting',
    timeBest: 'O(n)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(1)', stable: true, inPlace: true, year: null,
    descriptionEn: 'Builds the sorted list one element at a time by inserting each element at its correct position. Fast on nearly sorted data.',
    descriptionDe: 'Baut die sortierte Liste Element für Element auf, indem jedes an der richtigen Stelle eingefügt wird. Schnell bei fast sortierten Daten.',
  },
  {
    id: 'shell-sort', name: 'Shell Sort', category: 'sorting',
    timeBest: 'O(n log n)', timeAverage: 'O(n^1.25)', timeWorst: 'O(n²)', space: 'O(1)', stable: false, inPlace: true, year: 1959,
    descriptionEn: 'Generalisation of insertion sort that first compares elements far apart and shrinks the gap step by step.',
    descriptionDe: 'Verallgemeinerung von Insertion Sort, die zuerst weit entfernte Elemente vergleicht und den Abstand schrittweise verkleinert.',
  },
  {
    id: 'merge-sort', name: 'Merge Sort', category: 'sorting',
    timeBest: 'O(n log n)', timeAverage: 'O(n log n)', timeWorst: 'O(n log n)', space: 'O(n)', stable: true, inPlace: false, year: 1945,
    descriptionEn: 'Divide and conquer: splits the list in halves, sorts them recursively and merges the sorted halves.',
    descriptionDe: 'Teile und herrsche: teilt die Liste in Hälften, sortiert diese rekursiv und führt die sortierten Hälften zusammen.',
  },
  {
    id: 'quick-sort', name: 'Quick Sort', category: 'sorting',
    timeBest: 'O(n log n)', timeAverage: 'O(n log n)', timeWorst: 'O(n²)', space: 'O(log n)', stable: false, inPlace: true, year: 1961,
    descriptionEn: 'Picks a pivot, partitions the list into smaller and larger elements and sorts both parts recursively.',
    descriptionDe: 'Wählt ein Pivot-Element, teilt die Liste in kleinere und größere Elemente und sortiert beide Teile rekursiv.',
  },
  {
    id: 'heap-sort', name: 'Heap Sort', category: 'sorting',
    timeBest: 'O(n log n)', timeAverage: 'O(n log n)', timeWorst: 'O(n log n)', space: 'O(1)', stable: false, inPlace: true, year: 1964,
    descriptionEn: 'Builds a max-heap and repeatedly moves the largest element to the end of the array.',
    descriptionDe: 'Baut einen Max-Heap auf und verschiebt wiederholt das größte Element an das Ende des Arrays.',
  },
  {
    id: 'linear-search', name: 'Linear Search', category: 'searching',
    timeBest: 'O(1)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(1)', stable: null, inPlace: true, year: null,
    descriptionEn: 'Checks every element one after another until the target is found.',
    descriptionDe: 'Prüft jedes Element nacheinander, bis das gesuchte gefunden ist.',
  },
  {
    id: 'binary-search', name: 'Binary Search', category: 'searching',
    timeBest: 'O(1)', timeAverage: 'O(log n)', timeWorst: 'O(log n)', space: 'O(1)', stable: null, inPlace: true, year: 1946,
    descriptionEn: 'Halves the search interval of a sorted array in every step by comparing the target with the middle element.',
    descriptionDe: 'Halbiert in jedem Schritt das Suchintervall eines sortierten Arrays, indem das Ziel mit dem mittleren Element verglichen wird.',
  },
  {
    id: 'breadth-first-search', name: 'Breadth-First Search', category: 'graph',
    timeBest: 'O(V + E)', timeAverage: 'O(V + E)', timeWorst: 'O(V + E)', space: 'O(V)', stable: null, inPlace: null, year: 1959,
    descriptionEn: 'Explores a graph level by level using a queue. Finds shortest paths in unweighted graphs.',
    descriptionDe: 'Durchsucht einen Graphen Ebene für Ebene mithilfe einer Warteschlange. Findet kürzeste Wege in ungewichteten Graphen.',
  },
  {
    id: 'depth-first-search', name: 'Depth-First Search', category: 'graph',
    timeBest: 'O(V + E)', timeAverage: 'O(V + E)', timeWorst: 'O(V + E)', space: 'O(V)', stable: null, inPlace: null, year: null,
    descriptionEn: 'Follows one branch as deep as possible before backtracking, using a stack.',
    descriptionDe: 'Folgt einem Zweig so tief wie möglich, bevor zurückgegangen wird, mithilfe eines Stapels.',
  },
  {
    id: 'prim', name: "Prim's Algorithm", category: 'graph',
    timeBest: 'O(E log V)', timeAverage: 'O(E log V)', timeWorst: 'O(E log V)', space: 'O(V)', stable: null, inPlace: null, year: 1957,
    descriptionEn: 'Grows a minimum spanning tree from a start node by always adding the cheapest edge to a new node.',
    descriptionDe: 'Lässt einen minimalen Spannbaum von einem Startknoten aus wachsen, indem immer die günstigste Kante zu einem neuen Knoten ergänzt wird.',
  },
  {
    id: 'dijkstra', name: "Dijkstra's Algorithm", category: 'pathfinding',
    timeBest: 'O(E log V)', timeAverage: 'O(E log V)', timeWorst: 'O(E log V)', space: 'O(V)', stable: null, inPlace: null, year: 1959,
    descriptionEn: 'Finds the shortest paths from a source node in graphs with non-negative edge weights.',
    descriptionDe: 'Findet kürzeste Wege von einem Startknoten in Graphen mit nicht-negativen Kantengewichten.',
  },
  {
    id: 'a-star', name: 'A* Search', category: 'pathfinding',
    timeBest: 'O(E)', timeAverage: 'O(E log V)', timeWorst: 'O(E log V)', space: 'O(V)', stable: null, inPlace: null, year: 1968,
    descriptionEn: "Extends Dijkstra's algorithm with a heuristic (e.g. Manhattan distance) to reach the goal with fewer expanded nodes.",
    descriptionDe: 'Erweitert Dijkstra um eine Heuristik (z. B. Manhattan-Distanz), um das Ziel mit weniger untersuchten Knoten zu erreichen.',
  },
  {
    id: 'greedy-best-first', name: 'Greedy Best-First Search', category: 'pathfinding',
    timeBest: 'O(E)', timeAverage: 'O(E log V)', timeWorst: 'O(E log V)', space: 'O(V)', stable: null, inPlace: null, year: null,
    descriptionEn: 'Always expands the node that looks closest to the goal according to the heuristic. Fast, but paths are not always optimal.',
    descriptionDe: 'Erweitert immer den Knoten, der laut Heuristik dem Ziel am nächsten scheint. Schnell, aber Wege sind nicht immer optimal.',
  },
  {
    id: 'binary-search-tree', name: 'Binary Search Tree', category: 'tree',
    timeBest: 'O(log n)', timeAverage: 'O(log n)', timeWorst: 'O(n)', space: 'O(n)', stable: null, inPlace: null, year: 1960,
    descriptionEn: 'Stores keys so that left children are smaller and right children are larger, which allows fast search and insertion.',
    descriptionDe: 'Speichert Schlüssel so, dass linke Kinder kleiner und rechte Kinder größer sind. Dadurch sind Suche und Einfügen schnell.',
  },
  {
    id: 'inorder-traversal', name: 'In-Order Traversal', category: 'tree',
    timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(h)', stable: null, inPlace: null, year: null,
    descriptionEn: 'Visits left subtree, node, right subtree. Returns the keys of a binary search tree in sorted order.',
    descriptionDe: 'Besucht linken Teilbaum, Knoten, rechten Teilbaum. Liefert die Schlüssel eines Suchbaums sortiert.',
  },
  {
    id: 'preorder-traversal', name: 'Pre-Order Traversal', category: 'tree',
    timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(h)', stable: null, inPlace: null, year: null,
    descriptionEn: 'Visits node, left subtree, right subtree. Useful to copy a tree.',
    descriptionDe: 'Besucht Knoten, linken Teilbaum, rechten Teilbaum. Nützlich, um einen Baum zu kopieren.',
  },
  {
    id: 'postorder-traversal', name: 'Post-Order Traversal', category: 'tree',
    timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(h)', stable: null, inPlace: null, year: null,
    descriptionEn: 'Visits left subtree, right subtree, node. Useful to delete a tree.',
    descriptionDe: 'Besucht linken Teilbaum, rechten Teilbaum, Knoten. Nützlich, um einen Baum zu löschen.',
  },
  {
    id: 'level-order-traversal', name: 'Level-Order Traversal', category: 'tree',
    timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)', stable: null, inPlace: null, year: null,
    descriptionEn: 'Visits the tree level by level from top to bottom (breadth-first).',
    descriptionDe: 'Besucht den Baum Ebene für Ebene von oben nach unten (Breitensuche).',
  },
];
