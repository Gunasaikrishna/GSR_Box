/**
 * Free in-app voice calling — numbers are never exposed.
 *
 * The UI (screens/common/CallScreen) is a complete call experience with mock
 * connection states. To make it real with WebRTC (zero per-minute cost):
 *
 *   1. npm i react-native-webrtc  + add RECORD_AUDIO / MODIFY_AUDIO_SETTINGS permissions
 *   2. Signalling: a small socket.io / websocket room per order:  `call:<orderId>`
 *        caller  -> emit('offer', sdp)      callee -> emit('answer', sdp)
 *        both    -> emit('ice', candidate)
 *      Only riders/customers/vendors attached to that order may join the room (server check).
 *   3. NAT traversal: free STUN (stun:stun.l.google.com:19302). For users behind strict
 *      mobile NATs add a TURN server (self-host coturn) — that is the only running cost.
 *   4. Incoming call ring: send an FCM data push to the callee with { orderId, callerRole }.
 *
 * Phone numbers stay on the server; the app only ever receives masked numbers.
 */

export type CallState = 'connecting' | 'ringing' | 'connected' | 'ended';
