'use strict';

const { resolveLang } = require('../../utils/lang');
const {
  sendRequest,
  acceptRequest,
  declineRequest,
  removeFriend,
  listRequests,
} = require('../../database/friends');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'friend',
  category: 'social',
  description: 'Manage friend requests (add / accept / decline / remove / requests)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const action = (args[0] || '').toLowerCase();
    const target = message.mentions.users.first();

    const done = (messageKey, color = COLORS.success, vars = {}) =>
      message.reply(
        buildNotice({
          title: `${ICONS.user} ${t(lang, 'friends.title')}`,
          message: t(lang, messageKey, vars),
          color,
        })
      );

    if (action === 'requests' || action === 'list') {
      const requests = listRequests(message.author.id);
      return done('friends.requests', COLORS.neon, {
        list: requests.length ? requests.map((id) => `<@${id}>`).join(', ') : '-',
      });
    }

    if (!['add', 'accept', 'decline', 'remove'].includes(action)) {
      return message.reply(buildErrorNotice(lang, 'friends.usage'));
    }
    if (!target) return message.reply(buildErrorNotice(lang, 'economy.targetMissing'));

    if (action === 'add') {
      const result = sendRequest(message.author.id, target.id);
      if (!result.ok) {
        const keys = {
          self: 'friends.self',
          already: 'friends.already',
          pending: 'friends.pending',
        };
        return message.reply(buildErrorNotice(lang, keys[result.reason]));
      }
      return done('friends.requestSent', COLORS.success, { user: target.username });
    }

    if (action === 'accept') {
      const accepted = acceptRequest(message.author.id, target.id);
      if (!accepted) return message.reply(buildErrorNotice(lang, 'friends.noRequest'));
      require('../../systems/missions').trackActivity(message.author.id, 'friends', 1);
      return done('friends.accepted', COLORS.success, { user: target.username });
    }

    if (action === 'decline') {
      const declined = declineRequest(message.author.id, target.id);
      if (!declined) return message.reply(buildErrorNotice(lang, 'friends.noRequest'));
      return done('friends.declined', COLORS.warning, { user: target.username });
    }

    const removed = removeFriend(message.author.id, target.id);
    if (!removed) return message.reply(buildErrorNotice(lang, 'friends.notFriends'));
    return done('friends.removed', COLORS.warning, { user: target.username });
  },
};
