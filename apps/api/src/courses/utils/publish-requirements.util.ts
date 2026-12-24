export const PublishRequirement = {
  price: 'price',
  lectures: 'lectures',
  lectureContent: 'lecture_content',
  profitShare: 'profit_share',
} as const;

export type PublishRequirement =
  (typeof PublishRequirement)[keyof typeof PublishRequirement];

export type LectureState = {
  count: number;
  /** Lectures with neither content nor a video. */
  empty_ids: string[];
};

/** A lecture without a video, as saved. */
export function isEmptyLecture({ content }: { content: string }): boolean {
  return content.trim() === '';
}

export function missingLectureRequirements({
  count,
  empty_ids,
}: LectureState): PublishRequirement[] {
  if (count === 0) return [PublishRequirement.lectures];
  return empty_ids.length > 0 ? [PublishRequirement.lectureContent] : [];
}

/** A title, a description and a thumbnail are required to create a course. */
export function missingRequirements({
  price_cents,
  lectures,
  lacks_profit_share,
}: {
  price_cents: number | null;
  lectures: LectureState;
  /** A teacher's course in an academy that gave them no share yet. */
  lacks_profit_share: boolean;
}): PublishRequirement[] {
  return [
    ...(price_cents === null ? [PublishRequirement.price] : []),
    ...missingLectureRequirements(lectures),
    ...(lacks_profit_share ? [PublishRequirement.profitShare] : []),
  ];
}
