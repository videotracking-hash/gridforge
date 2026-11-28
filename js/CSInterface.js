/* CSInterface — subconjunto mínimo compatible (Adobe CEP).
   Suficiente para evalScript, host environment y eventos. */

function CSInterface() {}

CSInterface.EvalScript_ErrMessage = "EvalScript error.";

CSInterface.prototype.getHostEnvironment = function () {
    try {
        return JSON.parse(window.__adobe_cep__.getHostEnvironment());
    } catch (e) {
        return null;
    }
};

CSInterface.prototype.evalScript = function (script, callback) {
    if (callback === null || callback === undefined) { callback = function () {}; }
    try {
        window.__adobe_cep__.evalScript(script, callback);
    } catch (e) {
        callback(CSInterface.EvalScript_ErrMessage);
    }
};

CSInterface.prototype.addEventListener = function (type, listener, obj) {
    try {
        window.__adobe_cep__.addEventListener(type, listener, obj);
    } catch (e) {}
};

CSInterface.prototype.dispatchEvent = function (event) {
    try {
        if (typeof event === "string") { event = new CSEvent(event); }
        window.__adobe_cep__.dispatchEvent(event);
    } catch (e) {}
};

CSInterface.prototype.getSystemPath = function (pathType) {
    var path = decodeURI(window.__adobe_cep__.getSystemPath(pathType));
    if (path.indexOf("file://") === 0) {
        path = path.substring(7);
    }
    return path;
};

CSInterface.prototype.getExtensionID = function () {
    return this.getHostEnvironment().extensionId;
};

function CSEvent(type, scope, appId, extensionId) {
    this.type = type;
    this.scope = scope || "APPLICATION";
    this.appId = appId || "";
    this.extensionId = extensionId || "";
    this.data = "";
}
