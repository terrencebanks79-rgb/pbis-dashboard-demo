/* PBIS Portfolio Demo — Client-Side google.script.run Proxy Shim
 * Intercepts all Apps Script RPC calls and routes them to local mock handlers
 * in window.PBIS_DEMO_RPC with realistic async latency and safe demo fallbacks.
 */
(function (global) {
  'use strict';

  global.PBIS_DEMO_RPC = global.PBIS_DEMO_RPC || {};
  global.__PBIS_DEMO_RPC_LOG__ = global.__PBIS_DEMO_RPC_LOG__ || [];

  // Shared core handlers used across multiple dashboards
  Object.assign(global.PBIS_DEMO_RPC, {
    getWebAppUrl: function () {
      return './';
    },
    getLogoBase64: function () {
      var link = document.querySelector('link[rel="icon"]');
      return link ? link.href : '';
    },
    getSiteBrandingConfig: function () {
      return global.__SITE_BRANDING__ || global.PBIS_DEMO_DB.get().meta;
    },
    getMaintenanceMode: function () {
      return { on: false, note: '', start: '' };
    },
    getPbisAppAccessStatus: function () {
      var roleMeta = document.querySelector('meta[name="pbis-demo-role"]');
      return {
        authorized: true,
        role: roleMeta ? roleMeta.content : 'superadmin',
        email: 'm.patel@oakridgeusd.edu'
      };
    },
    getStudentPhotoDataUrl: function (studentId) {
      var st = global.PBIS_DEMO_DB.findStudent(studentId);
      return { ok: true, dataUrl: st ? st.avatar : '' };
    },
    getStudentPhotosBatch: function (ids) {
      var map = {};
      (ids || []).forEach(function (id) {
        var st = global.PBIS_DEMO_DB.findStudent(id);
        if (st) map[String(id)] = st.avatar;
      });
      return map;
    }
  });

  function createRunner(state) {
    var cfg = state || {
      successHandler: null,
      failureHandler: null,
      userObject: undefined
    };

    return new Proxy({}, {
      get: function (_target, prop) {
        if (prop === 'withSuccessHandler') {
          return function (fn) {
            return createRunner({
              successHandler: fn,
              failureHandler: cfg.failureHandler,
              userObject: cfg.userObject
            });
          };
        }
        if (prop === 'withFailureHandler') {
          return function (fn) {
            return createRunner({
              successHandler: cfg.successHandler,
              failureHandler: fn,
              userObject: cfg.userObject
            });
          };
        }
        if (prop === 'withUserObject') {
          return function (obj) {
            return createRunner({
              successHandler: cfg.successHandler,
              failureHandler: cfg.failureHandler,
              userObject: obj
            });
          };
        }

        // Actual RPC method invocation
        return function () {
          var args = Array.prototype.slice.call(arguments);
          var methodName = String(prop);
          var handler = global.PBIS_DEMO_RPC[methodName];
          var delay = 45 + Math.floor(Math.random() * 85);

          global.__PBIS_DEMO_RPC_LOG__.push({
            method: methodName,
            handled: typeof handler === 'function',
            ts: Date.now()
          });

          setTimeout(function () {
            try {
              var result;
              if (typeof handler === 'function') {
                result = handler.apply(null, args);
              } else {
                // Graceful fallback so unmapped admin/write buttons never crash
                if (typeof console !== 'undefined' && console.info) {
                  console.info('[PBIS Demo] Simulated RPC fallback:', methodName, args);
                }
                result = {
                  ok: true,
                  success: true,
                  demoSimulated: true,
                  message: 'Demo Mode: "' + methodName + '" simulated locally (no live Google Workspace changes made).'
                };
              }

              Promise.resolve(result).then(function (resolved) {
                if (typeof cfg.successHandler === 'function') {
                  cfg.successHandler(resolved, cfg.userObject);
                }
              }, function (err) {
                if (typeof cfg.failureHandler === 'function') {
                  cfg.failureHandler(err, cfg.userObject);
                }
              });
            } catch (err) {
              if (typeof cfg.failureHandler === 'function') {
                cfg.failureHandler(err, cfg.userObject);
              } else if (typeof console !== 'undefined' && console.error) {
                console.error('[PBIS Demo RPC Error]', methodName, err);
              }
            }
          }, delay);
        };
      }
    });
  }

  // Expose google.script.run + google.script.url + google.script.history
  global.google = global.google || {};
  global.google.script = global.google.script || {};
  global.google.script.run = createRunner();
  global.google.script.url = {
    getLocation: function (cb) {
      var params = {};
      var sp = new URLSearchParams(global.location.search);
      sp.forEach(function (v, k) {
        params[k] = v;
      });
      if (typeof cb === 'function') {
        cb({
          hash: global.location.hash.replace(/^#/, ''),
          parameter: params,
          parameters: params
        });
      }
    }
  };
  global.google.script.history = {
    push: function () {},
    replace: function () {},
    setChangeHandler: function () {}
  };
})(window);
