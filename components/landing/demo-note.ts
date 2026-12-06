import type { NoteDoc } from '@neoformuflash/contracts';

/**
 * Hand-authored sample NoteDoc rendered on the landing page showcase using the
 * exact same NoteDocView + KaTeX pipeline as live student notes.
 */
export const DEMO_SHOWCASE_NOTE: NoteDoc = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      level: 2,
      content: [{ type: 'text', text: "Gauss's law for electrostatics" }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'For any closed Gaussian surface ' },
        { type: 'inlineMath', latex: String.raw`\partial\Omega` },
        { type: 'text', text: ', the outward electric flux depends only on the enclosed charge ' },
        { type: 'inlineMath', latex: String.raw`Q_{\mathrm{enc}}` },
        { type: 'text', text: ':' },
      ],
    },
    {
      type: 'displayMath',
      latex: String.raw`\oint_{\partial\Omega} \mathbf{E}\cdot d\mathbf{A} = \frac{1}{\varepsilon_0}\iiint_{\Omega}\rho\, dV`,
    },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'Differential form via divergence theorem: ' },
                { type: 'inlineMath', latex: String.raw`\nabla \cdot \mathbf{E} = \rho / \varepsilon_0` },
              ],
            },
          ],
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'Spherical symmetry at radius ' },
                { type: 'inlineMath', latex: 'r' },
                { type: 'text', text: ' reduces the surface integral to ' },
                { type: 'inlineMath', latex: String.raw`4\pi r^2 E(r)` },
              ],
            },
          ],
        },
      ],
    },
  ],
};

export type ShowcaseCardPreview = {
  prompt: string;
  answer: NoteDoc;
  interval: string;
};

export const DEMO_SHOWCASE_CARDS: ShowcaseCardPreview[] = [
  {
    prompt: "Differential form of Gauss's law",
    answer: {
      type: 'doc',
      content: [{ type: 'displayMath', latex: String.raw`\nabla \cdot \mathbf{E} = \frac{\rho}{\varepsilon_0}` }],
    },
    interval: '4d',
  },
  {
    prompt: 'Flux integral over a closed Gaussian surface',
    answer: {
      type: 'doc',
      content: [{ type: 'displayMath', latex: String.raw`\oint_{\partial\Omega} \mathbf{E}\cdot d\mathbf{A} = \frac{Q_{\mathrm{enc}}}{\varepsilon_0}` }],
    },
    interval: '1d',
  },
  {
    prompt: 'Field outside a uniformly charged sphere',
    answer: {
      type: 'doc',
      content: [{ type: 'displayMath', latex: String.raw`E(r) = \frac{Q}{4\pi\varepsilon_0 r^2}` }],
    },
    interval: '12d',
  },
];
