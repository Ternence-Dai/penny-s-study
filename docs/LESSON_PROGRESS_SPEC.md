# Penny's Study — Chapter Progress v1

## Purpose
Record learner-marked completion at lesson-section granularity so long lessons can be resumed without treating page views as learning or completion as mastery.

## Behavior
- Each structured lesson section has an independent “已学完” checkbox.
- The UI displays completed sections / total sections and a next-uncompleted-section action.
- Progress is restored when the learner reopens a topic and is also reflected on its course card.
- Completion means only that the learner marked a section as completed. It is not a quiz result, mastery estimate, certification, or expert review.

## Data and safety
- Records are stored only in the current browser's localStorage under penny-science-lesson-progress-v1.
- The module does not transmit learner progress to a server or third-party service.
- A corrupt or unavailable store is write-protected; the module does not silently replace the raw value with an empty progress record.
- The store is bounded to 64 topics and each lesson to 32 sections. Least-recently-touched topic records are evicted only if the topic cap is exceeded.
- This progress store is separate from the question ledger and learning-artifact portfolio.
