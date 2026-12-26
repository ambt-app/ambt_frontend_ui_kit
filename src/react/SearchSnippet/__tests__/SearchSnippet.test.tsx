import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { searchSnippetClassNames } from '../../../core/SearchSnippet';
import { SearchSnippet } from '../SearchSnippet';

describe('SearchSnippet', () => {
  it('marks only the hits and keeps the text order', () => {
    const { container } = render(
      <SearchSnippet
        segments={[
          { text: 'Согласовал ' },
          { text: 'релиз', hit: true },
          { text: '-ноты с продуктом.' },
        ]}
      />,
    );

    const marks = container.querySelectorAll('mark');
    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveTextContent('релиз');
    expect(marks[0]).toHaveClass(searchSnippetClassNames.hit);
    expect(container.firstElementChild).toHaveTextContent('Согласовал релиз-ноты с продуктом.');
  });

  it('puts consumer nodes between texts as they are', () => {
    render(
      <SearchSnippet
        segments={[
          { text: 'Итоги ' },
          { text: 'релиза', hit: true },
          { text: ' — в ' },
          { node: <a href="/t/DEV-41">DEV-41 Сборка 1.6-rc2</a> },
        ]}
      />,
    );

    expect(screen.getByRole('link', { name: 'DEV-41 Сборка 1.6-rc2' })).toHaveAttribute(
      'href',
      '/t/DEV-41',
    );
  });

  it('prints markup in the text as text, never as HTML', () => {
    const { container } = render(
      <SearchSnippet segments={[{ text: '<img src=x onerror=alert(1)>', hit: true }]} />,
    );

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('mark')).toHaveTextContent('<img src=x onerror=alert(1)>');
  });

  it('renders nothing but the shell for an empty list', () => {
    const { container } = render(<SearchSnippet segments={[]} />);

    expect(container.firstElementChild).toBeEmptyDOMElement();
  });

  it('applies size and passes native attributes and className', () => {
    render(
      <SearchSnippet
        size="sm"
        className="row__file"
        data-testid="snippet"
        segments={[{ text: 'релиз', hit: true }, { text: '-ноты-1.6.png' }]}
      />,
    );

    expect(screen.getByTestId('snippet')).toHaveClass(
      searchSnippetClassNames.root,
      searchSnippetClassNames.sm,
      'row__file',
    );
  });
});
