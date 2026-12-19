export const choices = {
  category: ['Love', 'Gratitude', 'Friendship', 'Celebration', 'Reflection'],
  theme: ['Rose', 'Lavender', 'Sage'], font: ['Serif', 'Classic', 'Modern'],
  animation: ['Float', 'Fade', 'None'], envelope: ['Blush', 'Cream', 'Lilac'],
  privacy: ['public', 'private', 'code']
};

export const groups = {
  'Love and Romance': 'Pure Love|First Love|Secret Admirer|Long Distance Love|Unconditional Love|Deep Affection|Forever Together|Love Confession|Anniversary|Valentine’s Day|Missing You|Romantic Memories|Future Together|Promise of Love|Appreciation for Her|Appreciation for Him',
  'Emotional and Heartfelt': 'Deep Feelings|Emotional Letter|Heartfelt Message|Unspoken Words|Honest Confession|Words from the Heart|Personal Reflection|Healing and Growth|Letting Go|Moving Forward|Closure|Second Chances',
  'Appreciation and Gratitude': 'Thank You|Appreciation|Recognition|Gratitude|Special Person|Thank You for Staying|Thank You for Understanding|Life-Changing Person|Everyday Appreciation',
  'Friendship': 'Best Friend|Childhood Friend|Online Friendship|Long Distance Friendship|Friendship Appreciation|Sorry, Best Friend|Memories Together|Friendship Forever',
  'Apology and Reconciliation': 'Genuine Apology|Asking for Forgiveness|Making Things Right|Regret|Reconciliation|Misunderstanding|Second Chance|Honest Explanation',
  'Special Occasions': 'Birthday|Anniversary|Graduation|Valentine’s Day|Christmas|New Year|Mother’s Day|Father’s Day|Achievement|Congratulations|Graduation Appreciation',
  'Family': 'Mother|Father|Sister|Brother|Grandparents|Family Appreciation|Family Memories',
  'Encouragement and Motivation': 'You Can Do It|Never Give Up|Believe in Yourself|Keep Going|Life Advice|Encouragement|Support During Difficult Times|Proud of You',
  'Personal and Creative': 'Open When You Miss Me|Open When You’re Sad|Open When You Need Motivation|Read This Someday|Future Self|Memories|Personal Journal|Secret Message|Random Surprise|Custom Letter'
};
for (const key of Object.keys(groups)) groups[key] = groups[key].replaceAll('’',"'").split('|');
choices.category = [...new Set([...choices.category,...Object.values(groups).flat()])];
choices.alignment = ['Left','Center','Right'];
choices.background = ['Plain','Lined','Tinted'];
export const sorts = {newest:'Newest first',oldest:'Oldest first',alphabetical:'Alphabetical',updated:'Recently updated',scheduled:'Publication date',expiration:'Expiration date'};
