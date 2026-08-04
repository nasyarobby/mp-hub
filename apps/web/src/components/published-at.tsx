import {
  formatPublishedAt,
  formatPublishedAtDetail,
} from '../lib/format-published-at.js';

type Props = {
  iso: string;
  className?: string;
};

export function PublishedAt({ iso, className }: Props) {
  return (
    <time
      dateTime={iso}
      title={formatPublishedAtDetail(iso)}
      className={className}
    >
      {formatPublishedAt(iso)}
    </time>
  );
}
