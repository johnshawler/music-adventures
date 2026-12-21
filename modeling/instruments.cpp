// The Fingering Trainer's instruments, modelled in code: low-poly, cartoony, built from a few faceted shapes.
//   c++ -std=c++17 -O2 -o /tmp/instruments modeling/instruments.cpp && /tmp/instruments > src/instruments.js
// Each instrument has a body, and its keys: the spots the player lights. A key's number is its number in the backend's fingering
// editor (fp_<number> in its drawing), and the keys keep the places they have there, so a fingering edited in the backend can always be
// shown. A key added to the editor must be added here too. The trumpet, flute and bells lie across the picture; the others stand.
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <map>
#include <string>
#include <vector>
#include <algorithm>
#include <array>
using namespace std;
struct V { double x, y, z; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, double k) { return {a.x * k, a.y * k, a.z * k}; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V unit(V a) { double l = sqrt(a.x * a.x + a.y * a.y + a.z * a.z); return l > 1e-9 ? a * (1 / l) : V{1, 0, 0}; }
enum Mat { BRASS, BRIGHT, SILVER, EBONY, WOOD, MAPLE, IVORY, DARK, RED };
const char *MATN[] = {"brass", "bright", "silver", "ebony", "rosewood", "maple", "ivory", "hollow", "red"};
const double PI = acos(-1.0);
typedef pair<double, double> P2;

struct Key { int id; double x, y, z, w, h, rot; string label; double lx, ly; bool thumb, side; int s, off; double hw, hh; };
struct Part { string tag; Mat mat; vector<V> t; };
struct Model { string name; bool lying; double S; vector<Part> parts; vector<Key> keys; vector<pair<string, P2>> heads; double press[3] = {0, 0, -0.05}; };
static Model *M; static string TAG;
static vector<V> &tri(Mat m) { for (auto &p : M->parts) if (p.mat == m && p.tag == TAG) return p.t; M->parts.push_back({TAG, m, {}}); return M->parts.back().t; }
static void T(vector<V> &o, V a, V b, V c) { V n = cross(b - a, c - a); if (n.x * n.x + n.y * n.y + n.z * n.z < 1e-12) return; double S = M->S; o.push_back(a * S); o.push_back(b * S); o.push_back(c * S); }
static void Q(vector<V> &o, V a, V b, V c, V d) { T(o, a, b, c); T(o, a, c, d); }

// a turned shape: profile (radius, along) from one end to the other. Standing at (x, z), or lying along x at height y (lie)
static void lathe(Mat m, vector<P2> pr, double at = 0, double z = 0, int n = 8, bool lie = false, double flat = 0.85) {
  auto &o = tri(m); auto pt = [&](int i, int k) { double a = 2 * PI * (k + 0.5) / n, r = pr[i].first, u = pr[i].second; return lie ? V{u, at + r * cos(a), z + r * sin(a) * flat} : V{at - r * cos(a), u, z + r * sin(a) * flat}; };
  for (size_t i = 0; i + 1 < pr.size(); i++) for (int k = 0; k < n; k++) Q(o, pt(i, k + 1), pt(i, k), pt(i + 1, k), pt(i + 1, k + 1));
  for (int e : {0, (int)pr.size() - 1}) { V c = lie ? V{pr[e].second, at, z} : V{at, pr[e].second, z}; for (int k = 0; k < n; k++) e ? T(o, c, pt(e, k + 1), pt(e, k)) : T(o, c, pt(e, k), pt(e, k + 1)); }
}
// a bent tube through points, its radius running from r0 to r1
static void tube(Mat m, vector<V> p, double r0, double r1 = -1, int n = 6, int seg = 4, bool closed = false) {
  if (r1 < 0) r1 = r0; vector<V> c; int N = p.size(), L = closed ? N : N - 1;
  auto g = [&](int i) { return closed ? p[(i + N) % N] : p[max(0, min(N - 1, i))]; };
  for (int i = 0; i < L; i++) for (int s = 0; s < seg; s++) { double t = double(s) / seg; V a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2);
    c.push_back((b * 2 + (d - a) * t + (a * 2 - b * 5 + d * 4 - e) * (t * t) + (b * 3 - a - d * 3 + e) * (t * t * t)) * 0.5); }
  if (!closed) c.push_back(p.back()); int C = c.size(); auto &o = tri(m); vector<vector<V>> R(C);
  for (int i = 0; i < C; i++) { V t = unit(closed ? c[(i + 1) % C] - c[(i + C - 1) % C] : c[min(C - 1, i + 1)] - c[max(0, i - 1)]), a = unit(cross({0, 0, 1}, t)), b = cross(t, a); double r = r0 + (r1 - r0) * i / (C - 1);
    for (int k = 0; k < n; k++) { double q = 2 * PI * (k + 0.5) / n; R[i].push_back(c[i] + a * (r * cos(q)) + b * (r * sin(q))); } }
  for (int i = 0; i < (closed ? C : C - 1); i++) for (int k = 0; k < n; k++) { auto &A = R[i], &B = R[(i + 1) % C]; Q(o, A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]); }
  if (!closed) for (int k = 0; k < n; k++) { T(o, c[0], R[0][(k + 1) % n], R[0][k]); T(o, c[C - 1], R[C - 1][k], R[C - 1][(k + 1) % n]); }
}
static void rod(Mat m, V a, V b, double r, int n = 5) { tube(m, {a, b}, r, r, n, 1); }
// a slab with a cut edge, its outline given (seen from a point inside it); z0 its back, z1 its front
static void slab(Mat m, vector<P2> q, double z0, double z1, double cut = 0.02) {
  double cx = 0, cy = 0, A = 0; for (auto &p : q) { cx += p.first; cy += p.second; } cx /= q.size(); cy /= q.size(); int n = q.size();
  for (int i = 0; i < n; i++) A += q[i].first * q[(i + 1) % n].second - q[(i + 1) % n].first * q[i].second; if (A < 0) reverse(q.begin(), q.end());
  auto &o = tri(m); auto in = [&](int i, double z) { P2 p = q[i % n]; double dx = cx - p.first, dy = cy - p.second, l = max(1e-6, hypot(dx, dy)); return V{p.first + dx / l * cut, p.second + dy / l * cut, z}; }; auto at = [&](int i, double z) { return V{q[i % n].first, q[i % n].second, z}; };
  for (int i = 0; i < n; i++) { Q(o, at(i, z0), at(i + 1, z0), at(i + 1, z1 - cut), at(i, z1 - cut)); Q(o, at(i, z1 - cut), at(i + 1, z1 - cut), in(i + 1, z1), in(i, z1)); T(o, {cx, cy, z1}, in(i, z1), in(i + 1, z1)); T(o, {cx, cy, z0}, at(i + 1, z0), at(i, z0)); }
}
static vector<P2> oval(double x, double y, double w, double h, double rot = 0, int n = 8) { vector<P2> r; for (int k = 0; k < n; k++) { double a = 2 * PI * (k + 0.5) / n, u = w / 2 * cos(a), v = h / 2 * sin(a); r.push_back({x + u * cos(rot) - v * sin(rot), y + u * sin(rot) + v * cos(rot)}); } return r; }
static void cup(Mat m, double x, double y, double w, double h, double z0, double z1, double rot = 0, int n = 8) { slab(m, oval(x, y, w, h, rot, n), z0, z1, min(w, h) * 0.12); }
static void bar(Mat m, double x, double y, double w, double h, double z0, double z1, double cut = 0.015) { slab(m, {{x - w / 2, y - h / 2}, {x + w / 2, y - h / 2}, {x + w / 2, y + h / 2}, {x - w / 2, y + h / 2}}, z0, z1, cut); }

// ---- keys. Sizes in the model's own units (S turns them into the picture's)
struct O { string label = ""; double lx = 0, ly = 0; bool thumb = false; double rot = 0; double ax = 1e9, ay = 0; double z = 0.17; };
static Key &add(int id, double x, double y, double w, double h, double z, O o = {}) { M->keys.push_back({id, x, y, z, w, h, o.rot, o.label, o.lx, o.ly, o.thumb, false, -1, 0, 0, 0}); return M->keys.back(); }
// a side key: a metal cup for its gem, and where asked the arm that joins it to the body. Its parts carry its number, as it may be hidden
static void side(Mat m, int id, double x, double y, double w, double h, O o = {}) {
  Key &k = add(id, x, y, w, h, o.z, o); k.side = true; TAG = to_string(id);
  if (o.ax < 1e8) rod(m, {x, y, o.z - 0.07}, {o.ax, o.ay, 0.06}, 0.018);
  cup(m, x, y, w + 0.05, h + 0.05, o.z - 0.07, o.z - 0.015, o.rot); TAG = "";
}
static void mains(Mat m, vector<int> ids, vector<double> ys, double x, double lx, double z = 0.17, double r = 0.1) {
  const char *F[] = {"L1", "L2", "L3", "R1", "R2", "R3"}; for (size_t i = 0; i < ids.size(); i++) { add(ids[i], x, ys[i], r * 2, r * 2, z, {F[i], lx, ys[i]}); cup(m, x, ys[i], r * 2 + 0.055, r * 2 + 0.055, z - 0.08, z - 0.015); } }
static Model &start(vector<Model> &all, string n, double S, bool lying = false) { all.push_back({n, lying, S, {}, {}, {}}); M = &all.back(); TAG = ""; return all.back(); }

static void flute() {
  // the head with its lip plate at the left, as the editor draws it: the three left-hand keys, then the right hand's, then the foot
  const double R = 0.15; vector<pair<int, double>> f = {{12, -2.2}, {11, -1.37}, {10, -0.53}, {9, 0.58}, {8, 1.42}, {7, 2.25}};
  lathe(SILVER, {{0.1, -4.25}, {R, -4.2}, {R, 3.85}, {0.12, 3.9}}, 0, 0, 8, true);
  for (double x : {-4.12, -2.72, 2.62, 3.85}) lathe(BRIGHT, {{R, x - 0.07}, {R + 0.045, x - 0.05}, {R + 0.045, x + 0.05}, {R, x + 0.07}}, 0, 0, 8, true);
  cup(SILVER, -3.45, 0.02, 0.62, 0.42, 0.08, 0.19); cup(DARK, -3.45, 0.04, 0.22, 0.14, 0.17, 0.2);
  rod(SILVER, {-2.5, 0.2, 0.1}, {2.5, 0.2, 0.1}, 0.028); for (double x : {-2.5, -0.95, 0.05, 1.0, 1.84, 2.5}) cup(BRIGHT, x, 0.2, 0.1, 0.1, 0.06, 0.16);
  const char *F[] = {"L1", "L2", "L3", "R1", "R2", "R3"};
  for (int i = 0; i < 6; i++) { double x = f[i].second; add(f[i].first, x, 0, 0.4, 0.4, 0.25, {F[i], x, 0.4}); cup(SILVER, x, 0, 0.5, 0.5, 0.1, 0.23); }
  auto s = [](int id, double x, double y, double w, double h, O o = {}) { o.z = 0.24; side(SILVER, id, x, y, w, h, o); };
  s(13, -1.48, -0.44, 0.52, 0.24, {"Thumb", -0.86, -0.46, true, 0, -1.42, -0.1}); s(14, -2.16, -0.44, 0.34, 0.3, {"B♭", -2.56, -0.44, false, 0, -2.1, -0.1});
  s(1, 0.02, 0.4, 0.44, 0.26, {"A♭", 0.02, 0.68, false, 0, -0.04, 0.1}); s(16, 0.3, -0.36, 0.22, 0.2, {"", 0, 0, false, 0, 0.3, -0.1});
  s(2, 1.0, -0.36, 0.2, 0.28, {"", 0, 0, false, 0, 1.0, -0.1}); s(3, 1.84, -0.36, 0.2, 0.28, {"", 0, 0, false, 0, 1.84, -0.1});
  s(6, 2.92, 0, 0.24, 0.5, {"E♭", 2.92, 0.42}); s(15, 3.42, 0.25, 0.44, 0.17); s(5, 3.42, 0.03, 0.44, 0.17); s(4, 3.46, -0.21, 0.48, 0.2);
}
static void clarinet() {
  vector<double> ys = {0.63, 0.407, 0.182, -0.146, -0.37, -0.59};
  lathe(EBONY, {{0.22, -0.95}, {0.245, -0.93}, {0.2, -0.86}, {0.15, -0.76}, {0.12, -0.66}, {0.115, 0.9}, {0.1, 0.92}}); lathe(EBONY, {{0.1, 0.9}, {0.085, 0.95}, {0.05, 1.05}, {0.02, 1.07}});
  for (P2 c : vector<P2>{{0.245, -0.92}, {0.135, -0.69}, {0.13, 0.9}, {0.13, 0.735}, {0.13, 0.02}}) lathe(SILVER, {{c.first - 0.02, c.second - 0.025}, {c.first + 0.01, c.second - 0.01}, {c.first + 0.01, c.second + 0.01}, {c.first - 0.02, c.second + 0.025}});
  mains(SILVER, {4, 6, 7, 13, 17, 18}, ys, 0, -0.21);
  auto s = [](int id, double x, double y, double w, double h, O o = {}) { side(SILVER, id, x, y, w, h, o); };
  s(3, -0.46, 0.79, 0.1, 0.24, {"Reg", -0.64, 0.8, false, 0, -0.08, 0.77}); s(5, -0.46, 0.52, 0.18, 0.18, {"Thumb", -0.6, 0.36, true, 0, -0.08, 0.52});
  s(1, 0, 0.825, 0.12, 0.15); s(2, 0.28, 0.78, 0.11, 0.26, {"G♯", 0.43, 0.82, false, 0, 0.08, 0.74});
  s(23, 0.27, 0.3, 0.19, 0.09, {"", 0, 0, false, 0.2, 0.08, 0.28}); s(8, 0.29, 0.07, 0.19, 0.09, {"", 0, 0, false, 0, 0.08, 0.07});
  s(9, -0.47, 0.18, 0.17, 0.085); s(10, -0.47, 0.06, 0.17, 0.085); s(11, -0.47, -0.06, 0.17, 0.085, {"Side", -0.71, 0.0}); s(12, -0.47, -0.18, 0.17, 0.085);
  s(14, 0.52, -0.02, 0.17, 0.1, {"", 0, 0, false, 0.2}); s(15, 0.32, -0.21, 0.11, 0.27, {"L pinky", 0.44, -0.43}); s(16, 0.5, -0.22, 0.11, 0.25);
  s(24, -0.25, -0.48, 0.17, 0.065, {"", 0, 0, false, -0.2});
  s(19, -0.25, -0.765, 0.17, 0.085, {"", 0, 0, false, -0.15}); s(20, 0.02, -0.765, 0.22, 0.085, {"", 0, 0, false, -0.15}); s(21, -0.25, -0.89, 0.17, 0.085, {"", 0, 0, false, -0.15}); s(22, 0.02, -0.89, 0.22, 0.085, {"R pinky", -0.63, -0.83, false, -0.15});
}
static void sax() {
  const double X = -0.1; vector<double> ys = {0.66, 0.43, 0.2, -0.144, -0.373, -0.6};
  lathe(BRASS, {{0.12, -0.66}, {0.118, -0.3}, {0.095, 0.86}, {0.085, 0.93}}, X);
  tube(BRASS, {{X, 0.9, 0}, {X, 0.99, 0}, {X - 0.08, 1.05, 0}, {X - 0.24, 1.04, 0}}, 0.06, 0.04); tube(EBONY, {{X - 0.22, 1.04, 0}, {X - 0.4, 1.0, 0}}, 0.05, 0.02);
  tube(BRASS, {{X, -0.62, 0}, {X + 0.03, -0.76, 0}, {X + 0.15, -0.86, 0}, {X + 0.31, -0.885, 0}, {X + 0.47, -0.85, 0}, {X + 0.555, -0.75, 0}, {X + 0.565, -0.62, 0}}, 0.12, 0.14, 8);
  lathe(BRASS, {{0.14, -0.66}, {0.16, -0.5}, {0.19, -0.36}, {0.24, -0.25}, {0.31, -0.17}, {0.325, -0.15}, {0.29, -0.15}, {0.16, -0.32}}, X + 0.565);
  lathe(BRIGHT, {{0.3, -0.175}, {0.335, -0.165}, {0.335, -0.14}, {0.3, -0.135}}, X + 0.565); lathe(BRIGHT, {{0.13, -0.68}, {0.165, -0.66}, {0.165, -0.62}, {0.13, -0.6}}, X + 0.565); lathe(BRIGHT, {{0.1, -0.73}, {0.14, -0.71}, {0.14, -0.68}, {0.1, -0.66}}, X);
  lathe(BRIGHT, {{0.07, 0.9}, {0.11, 0.91}, {0.11, 0.94}, {0.07, 0.95}}, X);
  cup(BRIGHT, X + 0.565, -0.47, 0.2, 0.2, 0.12, 0.2); cup(BRIGHT, X + 0.33, -0.885, 0.17, 0.17, 0.1, 0.17);
  rod(BRIGHT, {X + 0.135, 0.55, 0.06}, {X + 0.135, -0.5, 0.06}, 0.016);
  mains(BRIGHT, {21, 20, 19, 18, 17, 16}, ys, X, X - 0.21);
  auto s = [](int id, double x, double y, double w, double h, O o = {}) { side(BRIGHT, id, x, y, w, h, o); };
  s(3, -0.56, 0.67, 0.17, 0.19, {"Octave", -0.6, 0.5, true, 0, X - 0.06, 0.56}); s(2, X, 0.835, 0.12, 0.12); s(15, X + 0.17, 0.545, 0.085, 0.085);
  s(6, 0.28, 0.8, 0.12, 0.17, {"", 0, 0, false, 0.2, X + 0.06, 0.78}); s(4, 0.44, 0.67, 0.12, 0.17, {"Palm", 0.67, 0.58, false, 0.2}); s(5, 0.27, 0.59, 0.12, 0.17, {"", 0, 0, false, 0.2, X + 0.06, 0.62});
  s(10, 0.36, 0.32, 0.28, 0.09, {"L pinky", 0.36, 0.43}); s(8, 0.28, 0.19, 0.12, 0.12); s(7, 0.44, 0.19, 0.12, 0.12); s(9, 0.36, 0.05, 0.28, 0.11, {"", 0, 0, false, 0, X + 0.08, 0.05});
  s(22, -0.53, 0.08, 0.13, 0.11); s(14, -0.53, -0.07, 0.13, 0.11, {"Side", -0.75, -0.07}); s(1, -0.53, -0.23, 0.13, 0.14); s(11, -0.4, -0.48, 0.2, 0.1, {"", 0, 0, false, -0.15, X - 0.06, -0.48});
  s(13, -0.53, -0.665, 0.22, 0.12, {"E♭", -0.74, -0.665}); s(12, -0.53, -0.83, 0.22, 0.14, {"C", -0.72, -0.83, false, 0, X, -0.74});
}
static void oboe() {
  // key 4 is the half hole: in the editor the small middle of L1, here a small key at L1's edge, so a finger can tell the two apart
  vector<double> ys = {0.68, 0.435, 0.195, -0.125, -0.405, -0.69};
  lathe(EBONY, {{0.14, -0.96}, {0.19, -0.93}, {0.18, -0.87}, {0.125, -0.78}, {0.11, -0.6}, {0.1, 0.3}, {0.085, 0.9}, {0.06, 0.93}}); lathe(MAPLE, {{0.025, 0.92}, {0.02, 1.0}, {0.035, 1.09}, {0.03, 1.1}});
  for (P2 c : vector<P2>{{0.19, -0.92}, {0.13, -0.79}, {0.11, 0.05}, {0.1, 0.88}}) lathe(SILVER, {{c.first - 0.02, c.second - 0.025}, {c.first + 0.012, c.second - 0.01}, {c.first + 0.012, c.second + 0.01}, {c.first - 0.02, c.second + 0.025}});
  mains(SILVER, {3, 5, 6, 11, 13, 15}, ys, 0, -0.21);
  auto s = [](int id, double x, double y, double w, double h, O o = {}) { side(SILVER, id, x, y, w, h, o); };
  s(1, -0.48, 0.74, 0.1, 0.28, {"Octave", -0.55, 0.53, true, 0, -0.07, 0.79}); s(2, 0.44, 0.74, 0.1, 0.28, {"", 0, 0, false, 0, 0.07, 0.79}); s(4, 0.185, 0.68, 0.095, 0.115, {"Half", 0.28, 0.55});
  s(7, 0.36, 0.14, 0.2, 0.1, {"", 0, 0, false, 0.4}); s(8, 0.54, 0.0, 0.17, 0.1, {"L pinky", 0.54, -0.18, false, 0.4}); s(9, 0.3, -0.06, 0.12, 0.11, {"", 0, 0, false, 0, 0.07, -0.02}); s(10, -0.48, -0.1, 0.1, 0.3, {"", 0, 0, false, 0, -0.07, 0.02});
  s(12, 0, -0.265, 0.15, 0.06); s(14, 0, -0.5475, 0.19, 0.065, {"F", 0.2, -0.5475});
  s(16, -0.46, -0.64, 0.19, 0.12, {"R pinky", -0.52, -0.5, false, 0.2}); s(17, -0.26, -0.83, 0.17, 0.12); s(18, -0.49, -0.83, 0.17, 0.12);
}
static void bassoon() {
  // the thumbs' keys on the left, as in the editor; L1 is in two halves (9 and 10), for the half hole
  const double X = 0.3; vector<double> ys = {0.57, 0.325, -0.057, -0.305, -0.555};
  lathe(WOOD, {{0.12, -0.7}, {0.12, 0.84}, {0.145, 0.88}, {0.145, 0.97}, {0.11, 1.0}}, -0.3); lathe(WOOD, {{0.125, -0.7}, {0.115, 0.88}, {0.09, 0.92}}, X);
  lathe(IVORY, {{0.13, 0.96}, {0.16, 0.97}, {0.16, 1.01}, {0.13, 1.02}}, -0.3); slab(WOOD, {{-0.43, -0.92}, {0.43, -0.92}, {0.45, -0.62}, {-0.45, -0.62}}, -0.1, 0.1); slab(SILVER, {{-0.45, -0.97}, {0.45, -0.97}, {0.45, -0.91}, {-0.45, -0.91}}, -0.12, 0.12);
  for (double x : {-0.3, X}) for (double y : {0.04, -0.6}) lathe(SILVER, {{0.11, y - 0.025}, {0.14, y - 0.01}, {0.14, y + 0.01}, {0.11, y + 0.025}}, x);
  tube(SILVER, {{X, 0.9, 0}, {X + 0.02, 1.0, 0}, {X + 0.14, 1.05, 0}, {X + 0.3, 1.0, 0}, {X + 0.36, 0.93, 0}}, 0.025, 0.018); 
  const char *F[] = {"L2", "L3", "R1", "R2", "R3"}; int ids[] = {12, 13, 21, 22, 24};
  cup(SILVER, X, 0.795, 0.27, 0.27, 0.09, 0.155); add(9, X, 0.845, 0.2, 0.085, 0.17); add(10, X, 0.745, 0.2, 0.085, 0.17, {"L1", X - 0.19, 0.8});
  for (int i = 0; i < 5; i++) { add(ids[i], X, ys[i], 0.2, 0.2, 0.17, {F[i], X - 0.2, ys[i]}); cup(SILVER, X, ys[i], 0.255, 0.255, 0.09, 0.155); }
  auto s = [](int id, double x, double y, double w, double h, O o = {}) { side(SILVER, id, x, y, w, h, o); };
  s(1, -0.72, 0.64, 0.12, 0.18); s(2, -0.56, 0.69, 0.11, 0.24); s(3, -0.41, 0.69, 0.11, 0.24); s(5, -0.22, 0.66, 0.12, 0.2, {"L thumb", -0.6, 0.89});
  s(4, -0.68, 0.35, 0.12, 0.3); s(6, -0.22, 0.47, 0.24, 0.09); s(7, -0.16, 0.31, 0.17, 0.15); s(8, -0.39, 0.21, 0.15, 0.09);
  s(16, -0.3, 0.015, 0.25, 0.13, {"R thumb", -0.63, -0.1}); s(17, -0.28, -0.15, 0.2, 0.13); s(18, -0.28, -0.31, 0.16, 0.11); s(19, -0.17, -0.45, 0.16, 0.11);
  s(11, 0.53, 0.69, 0.19, 0.08, {"", 0, 0, false, 0, X + 0.08, 0.69}); s(14, 0.58, 0.34, 0.18, 0.08, {"L pinky", 0.6, 0.47, false, 0, X + 0.08, 0.34}); s(15, 0.58, 0.22, 0.18, 0.08); s(20, 0.11, 0.095, 0.12, 0.1);
  s(23, 0.5, -0.43, 0.19, 0.08, {"", 0, 0, false, 0, X + 0.08, -0.43}); s(25, 0.53, -0.68, 0.13, 0.12, {"R pinky", 0.62, -0.555}); s(26, 0.47, -0.85, 0.17, 0.13); s(27, 0.68, -0.8, 0.14, 0.14);
}

// ---- brass. Valves: a casing, its caps, and the button (the key's own moving part), which goes down
static void valve(int id, double x, double top, double len, double r, double z, double gem) {
  lathe(BRASS, {{r, top - len}, {r, top - 0.02}}, x, z); lathe(BRIGHT, {{r * 0.4, top - len - 0.12}, {r * 0.95, top - len - 0.07}, {r * 1.14, top - len - 0.03}, {r * 1.14, top - len + 0.05}, {r, top - len + 0.07}}, x, z); lathe(BRIGHT, {{r, top - 0.06}, {r * 1.14, top - 0.04}, {r * 1.14, top + 0.03}, {r * 0.5, top + 0.08}}, x, z);
  double y = top + 0.24 + gem / 2; Key &k = add(id, x, y, gem, gem, z + 0.14, {to_string(id), x, top - len * 0.5}); k.hw = max(gem, 2.4 * r); k.hh = gem + len; 
  TAG = "press:" + to_string(id); lathe(SILVER, {{0.035, top}, {0.035, y - 0.05}}, x, z); cup(BRIGHT, x, y, gem + 0.09, gem + 0.09, z + 0.02, z + 0.12); TAG = "";
}
static void trumpet() {
  // mouthpiece at the left, bell at the right, the first valve nearest the player
  M->press[1] = -0.16; M->press[2] = 0;
  tube(BRASS, {{-3.3, 0.2, 0}, {0.0, 0.2, 0}, {2.0, 0.2, 0}, {2.45, 0.12, 0}, {2.6, -0.1, 0}, {2.45, -0.32, 0}, {2.0, -0.4, 0}, {0.9, -0.4, 0}}, 0.075, 0.085, 6);
  tube(BRASS, {{-0.9, -0.4, 0}, {-1.9, -0.4, 0}, {-2.3, -0.33, 0}, {-2.45, -0.14, -0.1}, {-2.3, 0.04, -0.2}, {-1.9, 0.08, -0.22}, {0, 0.08, -0.22}, {1.6, 0.08, -0.2}, {2.7, 0.0, -0.05}}, 0.085, 0.12, 6);
  lathe(BRASS, {{0.12, 2.5}, {0.15, 3.0}, {0.21, 3.45}, {0.32, 3.8}, {0.5, 4.02}, {0.58, 4.08}, {0.5, 4.08}, {0.2, 3.7}}, 0.0, 0, 10, true); lathe(BRIGHT, {{0.54, 4.03}, {0.61, 4.06}, {0.61, 4.11}, {0.54, 4.13}}, 0.0, 0, 10, true);
  lathe(SILVER, {{0.19, -4.2}, {0.2, -4.12}, {0.16, -3.98}, {0.07, -3.85}, {0.06, -3.35}, {0.095, -3.3}}, 0.2, 0, 8, true);
  for (double x : {-2.6, 1.7}) lathe(BRIGHT, {{0.07, x - 0.14}, {0.11, x - 0.11}, {0.11, x + 0.11}, {0.07, x + 0.14}}, 0.2, 0, 8, true);
  rod(BRIGHT, {1.9, 0.2, 0}, {1.9, -0.4, 0}, 0.04); rod(BRIGHT, {-1.7, 0.2, 0}, {-1.7, -0.4, 0}, 0.04); tube(BRIGHT, {{1.55, 0.28, 0}, {1.5, 0.42, 0}, {1.62, 0.52, 0}, {1.8, 0.5, 0}}, 0.035);
  valve(1, -0.75, 0.16, 0.66, 0.25, 0.14, 0.3); valve(2, 0, 0.16, 0.66, 0.25, 0.14, 0.3); valve(3, 0.75, 0.16, 0.66, 0.25, 0.14, 0.3);
}
// the upright brass: a tall oval of tubing, the bell opening at the top, and the valves across the front
static void upright(double w, double r, double bell, bool wrap) {
  M->press[1] = -0.16; M->press[2] = 0;
  double L = -w, Rr = w * 0.62;
  tube(BRASS, {{Rr, 0.7, -0.12}, {Rr, -0.4, -0.12}, {Rr, -1.2, -0.12}, {Rr * 0.6, -1.68, -0.12}, {0, -1.8, -0.12}, {L * 0.65, -1.68, -0.12}, {L, -1.2, -0.12}, {L, -0.2, -0.12}, {L, 0.65, -0.12}, {L * 0.75, 1.0, -0.12}, {L * 0.45, 1.05, -0.12}, {L * 0.22, 0.75, -0.16}, {L * 0.2, -0.2, -0.2}, {L * 0.2, -1.1, -0.2}}, r * 1.25, r * 0.6, 8);
  if (wrap) tube(BRASS, {{w * 0.2, 0.9, -0.2}, {w * 0.2, -0.9, -0.15}, {0, -1.35, -0.1}, {L * 0.5, -1.35, -0.05}, {L * 0.68, -1.0, 0}, {L * 0.68, 0.1, 0}}, r * 0.6, r * 0.5, 6);
  lathe(BRASS, {{r * 1.2, 0.4}, {r * 1.35, 0.8}, {r * 1.7, 1.15}, {bell * 0.62, 1.45}, {bell * 0.9, 1.66}, {bell, 1.72}, {bell * 0.88, 1.74}, {r * 1.3, 1.3}}, Rr, -0.12, 10); lathe(BRIGHT, {{bell * 0.95, 1.67}, {bell * 1.06, 1.7}, {bell * 1.06, 1.76}, {bell * 0.95, 1.78}}, Rr, -0.12, 10);
  tube(BRASS, {{L * 0.2, 0.3, 0}, {L * 0.5, 0.75, 0.1}, {L * 0.95, 1.15, 0.15}, {L * 1.1, 1.22, 0.16}}, 0.05, 0.045); lathe(SILVER, {{0.05, L * 1.1 - 0.02}, {0.06, L * 1.1 - 0.1}, {0.13, L * 1.1 - 0.2}, {0.13, L * 1.1 - 0.24}}, 1.22, 0.16, 8, true);
  tube(BRASS, {{-0.72, -0.75, 0.1}, {-0.72, -1.0, 0.1}, {-0.4, -1.08, 0.1}, {-0.1, -1.0, 0.1}, {-0.1, -0.75, 0.1}}, 0.055); tube(BRASS, {{0.1, -0.75, 0.1}, {0.1, -0.95, 0.1}, {0.4, -1.02, 0.1}, {0.72, -0.95, 0.1}, {0.72, -0.75, 0.1}}, 0.055);
  rod(BRIGHT, {-0.75, -0.2, 0.1}, {0.75, -0.2, 0.1}, 0.05); rod(BRIGHT, {-0.75, -0.6, 0.1}, {0.75, -0.6, 0.1}, 0.05);
  valve(1, -0.56, 0.1, 0.95, 0.21, 0.28, 0.36); valve(2, 0, 0.1, 0.95, 0.21, 0.28, 0.36); valve(3, 0.56, 0.1, 0.95, 0.21, 0.28, 0.36);
}
static void horn(bool trigger) {
  // the round coil, the bell opening below at the right, and the three levers (with a thumb trigger on the double horn)
  M->press[1] = -0.05; M->press[2] = -0.07; auto ring = [](double r, double x, double y, double z, double t) { vector<V> p; for (int k = 0; k < 14; k++) p.push_back({x + r * cos(2 * PI * k / 14), y + r * sin(2 * PI * k / 14), z}); tube(BRASS, p, t, t, 6, 1, true); };
  ring(1.12, -0.1, -0.35, -0.15, 0.11); ring(0.86, -0.1, -0.35, -0.08, 0.075); if (trigger) ring(0.66, -0.1, -0.35, -0.04, 0.065);
  tube(BRASS, {{-1.1, 0.2, 0}, {-1.3, 0.75, 0}, {-1.42, 1.3, 0}}, 0.06, 0.045); lathe(SILVER, {{0.05, 1.28}, {0.06, 1.42}, {0.12, 1.58}, {0.12, 1.63}}, -1.42);
  { // the bell, a wide funnel facing down and right
    vector<V> p = {{0.75, 0.3, -0.1}, {0.98, -0.25, -0.05}, {0.95, -0.85, 0.0}, {0.75, -1.25, 0.05}}; tube(BRASS, p, 0.12, 0.3, 8, 3); lathe(BRASS, {{0.78, -1.85}, {0.72, -1.8}, {0.5, -1.62}, {0.34, -1.4}, {0.26, -1.15}}, 0.72, 0.05, 10); lathe(BRIGHT, {{0.74, -1.9}, {0.82, -1.88}, {0.82, -1.82}, {0.74, -1.79}}, 0.72, 0.05, 10); }
  vector<double> xs = {-0.5, 0.05, 0.6}; rod(BRIGHT, {-0.8, 0.12, 0.16}, {0.85, 0.12, 0.16}, 0.055);
  for (int i = 0; i < 3; i++) { double x = xs[i]; lathe(BRASS, {{0.2, -0.72}, {0.23, -0.68}, {0.23, -0.4}, {0.2, -0.36}}, x, 0.0); cup(BRIGHT, x, -0.54, 0.34, 0.34, 0.16, 0.24); cup(BRASS, x, -0.54, 0.14, 0.14, 0.22, 0.28);
    Key &k = add(i + 1, x, 0.86, 0.36, 0.36, 0.34, {to_string(i + 1), x, 0.4}); k.hw = 0.53; k.hh = 1.0; TAG = "press:" + to_string(i + 1); slab(BRIGHT, {{x - 0.05, -0.5}, {x + 0.05, -0.5}, {x + 0.09, 0.5}, {x - 0.09, 0.5}}, 0.22, 0.28); cup(BRIGHT, x, 0.86, 0.48, 0.74, 0.22, 0.32); TAG = ""; }
  if (trigger) { Key &k = add(4, -1.2, 0.42, 0.34, 0.34, 0.34, {"Trigger", -1.2, 0.08}); k.hw = k.hh = 0.5; TAG = "press:4"; cup(BRIGHT, -1.2, 0.42, 0.45, 0.45, 0.22, 0.32); rod(BRIGHT, {-1.2, 0.42, 0.24}, {-0.75, -0.2, 0.12}, 0.04); TAG = ""; }
}
static void trombone() {
  // seven positions down the slide, each a half step longer than the last; the handle (tag "slide") goes to the one touched
  const double X = 0.55, W = 0.3; auto y = [](int p) { return 1.12 - 2.75 * (pow(2, (p - 1) / 12.0) - 1) / (sqrt(2) - 1); };
  for (int s : {-1, 1}) lathe(SILVER, {{0.05, -1.85}, {0.05, 1.8}}, X + s * W); tube(BRASS, {{X - W, -1.75, 0}, {X - W * 0.9, -1.92, 0}, {X, -1.98, 0}, {X + W * 0.9, -1.92, 0}, {X + W, -1.75, 0}}, 0.08);
  lathe(SILVER, {{0.06, 1.75}, {0.07, 1.85}, {0.14, 2.0}, {0.14, 2.05}}, X + W); rod(BRIGHT, {X - W, 1.5, 0}, {X + W, 1.5, 0}, 0.05);
  tube(BRASS, {{X - W, 1.55, 0}, {X - W, 1.8, -0.05}, {X - 0.55, 1.98, -0.1}, {-0.55, 1.98, -0.1}, {-0.82, 1.75, -0.1}, {-0.85, 1.3, -0.1}, {-0.85, 0.0, -0.1}}, 0.075, 0.12, 6);
  lathe(BRASS, {{0.66, -1.12}, {0.6, -1.06}, {0.4, -0.88}, {0.25, -0.6}, {0.16, -0.2}, {0.12, 0.2}}, -0.85, -0.1, 10); lathe(BRIGHT, {{0.62, -1.17}, {0.7, -1.15}, {0.7, -1.09}, {0.62, -1.06}}, -0.85, -0.1, 10); rod(BRIGHT, {-0.85, 1.2, -0.1}, {X - W, 1.2, 0}, 0.045);
  const char *N[] = {"1st", "2nd", "3rd", "4th", "5th", "6th", "7th"}; for (int p = 1; p <= 7; p++) { Key &k = add(p, X, y(p), 0.25, 0.25, 0.14, {N[p - 1], X + 0.68, y(p)}); k.hw = 1.3; k.hh = 0.4; cup(BRIGHT, X, y(p), 0.31, 0.31, 0.0, 0.12); }
  TAG = "slide"; rod(BRIGHT, {X - W, y(1) , 0.0}, {X + W, y(1), 0.0}, 0.06); for (int s : {-1, 1}) lathe(BRIGHT, {{0.08, y(1) - 0.16}, {0.11, y(1) - 0.12}, {0.11, y(1) + 0.12}, {0.08, y(1) + 0.16}}, X + s * W); TAG = "";
}

// ---- strings: the neck from its head down, the body's shoulders rising from below. A spot is string s, off half steps up
static double up(double L, int n) { return L * (1 - pow(2, -n / 12.0)); }
static const double XS[] = {-0.405, -0.135, 0.135, 0.405};
static void fingerboard(Mat wood, double nut) { slab(MAPLE, {{-0.42, nut}, {-0.46, -1.1}, {0.46, -1.1}, {0.42, nut}}, -0.1, 0.02); slab(wood, {{-0.5, nut}, {-0.57, -1.0}, {0.57, -1.0}, {0.5, nut}}, 0.02, 0.09); bar(IVORY, 0, nut, 1.02, 0.045, 0.05, 0.14); }
static void electricbass() {
  const double L = 5.4, NUT = 0.5; auto fret = [&](int f) { return NUT - up(L, f); }; auto gy = [&](int f) { return f ? fret(f) + 0.1 : 0.63; };
  slab(RED, {{-0.75, -0.62}, {-0.98, -0.5}, {-1.05, -0.75}, {-0.95, -1.3}, {0.95, -1.3}, {0.98, -0.95}, {0.8, -0.78}, {0.62, -0.86}}, -0.16, 0.0, 0.05);
  slab(MAPLE, {{-0.48, 0.48}, {0.48, 0.48}, {0.52, 0.72}, {0.36, 1.02}, {0.1, 1.08}, {-0.36, 1.0}, {-0.52, 0.78}}, -0.08, 0.05, 0.03);
  for (int s : {-1, 1}) for (double y : {0.76, 0.93}) { rod(SILVER, {s * 0.38, y, 0}, {s * 0.64, y, 0}, 0.025); cup(SILVER, s * 0.68, y, 0.12, 0.13, -0.04, 0.05); cup(SILVER, s * 0.3, y, 0.09, 0.09, 0.04, 0.1); }
  fingerboard(WOOD, NUT); for (int f = 1; f <= 5; f++) bar(SILVER, 0, fret(f), 1.0 + 0.02 * f, 0.022, 0.08, 0.115, 0.005); for (int f : {3, 5}) cup(IVORY, 0, fret(f) + 0.1, 0.08, 0.08, 0.08, 0.1);
  for (int s = 0; s < 4; s++) rod(SILVER, {XS[s], 0.8, 0.12}, {XS[s], -1.2, 0.12}, 0.016 - 0.0025 * s, 4);
  const char *N[] = {"Open", "1", "2", "3", "4", "5"}, *H[] = {"E", "A", "D", "G"};
  for (int s = 0; s < 4; s++) { M->heads.push_back({H[s], {XS[s], 0.79}}); for (int f = 0; f <= (s == 3 ? 5 : 4); f++) { int id = f == 5 ? 21 : s + 1 + 4 * f; Key &k = add(id, XS[s], gy(f), 0.19, 0.17, 0.16, {s ? "" : N[f], -0.74, gy(f)}); if (f == 5) { k.label = "5"; k.lx = -0.74; } k.hw = 0.265; k.hh = 0.23; k.s = s; k.off = f; } }
}
// wide: how broad the body is; viola: the editor numbers the viola's spots string by string, the others row by row
static void bowed(double wide, vector<string> names, vector<string> labels, bool viola, bool slope) {
  const double L = 3.9, NUT = 0.5; auto y = [&](int o) { return o ? NUT - up(L, o) : 0.63; };
  vector<P2> b; double w = wide; if (slope) b = {{-0.3, -0.5}, {-0.62, -0.68}, {-w, -0.98}, {-w - 0.02, -1.3}, {w + 0.02, -1.3}, {w, -0.98}, {0.62, -0.68}, {0.3, -0.5}}; else b = {{-0.3, -0.58}, {-0.7, -0.55}, {-w, -0.74}, {-w - 0.02, -1.0}, {-w + 0.12, -1.3}, {w - 0.12, -1.3}, {w + 0.02, -1.0}, {w, -0.74}, {0.7, -0.55}, {0.3, -0.58}};
  slab(WOOD, b, -0.22, -0.1, 0.03); { vector<P2> t = b; for (auto &p : t) { p.first *= 0.95; p.second -= 0.03; } slab(MAPLE, t, -0.12, -0.03, 0.05); }
  slab(WOOD, {{-0.34, 0.48}, {0.34, 0.48}, {0.26, 0.95}, {-0.26, 0.95}}, -0.1, 0.03, 0.02); { vector<V> p; for (int k = 0; k <= 9; k++) { double a = -0.4 * PI + k * PI * 0.3, r = 0.16 - 0.012 * k; p.push_back({r * cos(a), 1.02 + r * sin(a), 0.0}); } tube(WOOD, p, 0.085, 0.05, 6, 2); }
  for (int i = 0; i < 4; i++) { int s = i % 2 ? 1 : -1; double yy = 0.76 + 0.05 * i; rod(EBONY, {s * 0.25, yy, 0}, {s * 0.5, yy, 0}, 0.025); cup(EBONY, s * 0.56, yy, 0.16, 0.1, -0.04, 0.05); }
  fingerboard(EBONY, NUT); for (int s = 0; s < 4; s++) rod(SILVER, {XS[s], 0.85, 0.12}, {XS[s], -1.25, 0.12}, 0.015 - 0.0025 * s, 4);
  int row[] = {1, 25, 5, 9, 13, 17, 29, 21}, vi[] = {1, 0, 2, 3, 4, 5, 0, 6};
  for (int s = 0; s < 4; s++) { M->heads.push_back({names[s], {XS[s], 0.79}}); for (int o = 0; o < 8; o++) { int id = !viola ? row[o] + s : o == 1 ? 28 - s : o == 6 ? 32 - s : vi[o] + 6 * s; Key &k = add(id, XS[s], y(o), 0.17, 0.145, 0.16, {s ? "" : labels[o], -0.76, y(o)}); k.hw = 0.265; k.hh = 0.155; k.s = s; k.off = o; } }
}
// ---- bells: one octave, C to B, of bars on a frame; the black keys' bars in a row above. A bar's number here is its half step from C
static void bells() {
  const double ST = 0.84; slab(WOOD, {{-3.2, -0.8}, {3.15, -0.72}, {3.15, 0.66}, {-3.2, 0.74}}, -0.2, -0.07, 0.06); slab(RED, {{-3.05, -0.7}, {3.0, -0.63}, {3.0, 0.57}, {-3.05, 0.64}}, -0.1, -0.03, 0.03);
  for (int e : {-1, 1}) { tube(BRIGHT, {{e * 3.12, 0.3, -0.12}, {e * 3.42, 0.22, -0.1}, {e * 3.42, -0.3, -0.1}, {e * 3.12, -0.38, -0.12}}, 0.06); }
  const char *N[] = {"C", "", "D", "", "E", "F", "", "G", "", "A", "", "B"}; int n = -1;
  for (int k = 0; k < 12; k++) { bool sh = !N[k][0]; if (!sh) n++; double x = (n - 3 + (sh ? 0.5 : 0)) * ST, h = (sh ? 0.54 : 0.72) - 0.1 * (x / ST + 3) / 6, y = sh ? 0.33 : -0.34; bar(sh ? BRIGHT : SILVER, x, y, 0.72, h, 0.0, 0.09, 0.03); for (int t : {-1, 1}) cup(BRASS, x + t * 0.27, y + h * 0.3, 0.07, 0.07, 0.08, 0.12);
    Key &q = add(k, x, y + (sh ? 0 : 0.12), 0.28, 0.28, 0.13, {N[k], x, -0.57}); q.hw = ST * 0.97; q.hh = 0.62; }
}

static string b64(const vector<uint8_t> &d) { static const char *A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; string o; for (size_t i = 0; i < d.size(); i += 3) { uint32_t v = d[i] << 16 | (i + 1 < d.size() ? d[i + 1] << 8 : 0) | (i + 2 < d.size() ? d[i + 2] : 0); o += A[v >> 18]; o += A[v >> 12 & 63]; o += i + 1 < d.size() ? A[v >> 6 & 63] : '='; o += i + 2 < d.size() ? A[v & 63] : '='; } return o; }
int main() {
  vector<Model> all; all.reserve(40); const double S = 1.6, B = 0.82;   // (standing, as high as the picture has room for between its captions)
  start(all, "flute", 0.9, true); flute(); start(all, "clarinet", S); clarinet(); start(all, "sax", S); sax(); start(all, "oboe", S); oboe(); start(all, "bassoon", S); bassoon();
  start(all, "trumpet", 0.9, true); trumpet(); start(all, "euphonium", B); upright(1.15, 0.15, 0.62, false); start(all, "tuba", B); upright(1.3, 0.2, 0.78, true);
  start(all, "horn", B); horn(false); start(all, "dhorn", B); horn(true); start(all, "trombone", B); trombone(); start(all, "bells", 0.8, true); bells(); start(all, "electricbass", S); electricbass();
  vector<string> vl = {"Open", "Low 1", "1", "Low 2", "High 2", "3", "High 3", "4"}, cl = {"Open", "Low 1", "1", "2", "3", "4", "Mid 4", "High 4"}, db = {"Open", "Low 1", "1", "2", "4", "III 1", "III 2", "III 4"};
  start(all, "violin", S); bowed(0.95, {"G", "D", "A", "E"}, vl, false, false); start(all, "viola", S); bowed(1.0, {"C", "G", "D", "A"}, vl, true, false); start(all, "cello", S); bowed(1.05, {"C", "G", "D", "A"}, cl, false, false); start(all, "doublebass", S); bowed(1.08, {"E", "A", "D", "G"}, db, false, true);
  printf("// Made by modeling/instruments.cpp: change the models there and run it again (its first lines say how).\n// parts: [material, tag, corners (int16, 1/4000 of a unit), triangles (uint16)]; keys: the spots the player lights, by the backend's numbers\nconst INSTRUMENT_MODELS = {\n");
  for (auto &m : all) { size_t tris = 0; M = &m; printf("%s: { lying: %s, press: [%g, %g, %g], heads: [", m.name.c_str(), m.lying ? "true" : "false", m.press[0], m.press[1], m.press[2]);
    for (auto &h : m.heads) printf("['%s', %.3f, %.3f], ", h.first.c_str(), h.second.first * m.S, h.second.second * m.S); printf("],\n  keys: [");
    for (auto &k : m.keys) { double s = m.S; printf("{ id: %d, x: %.3f, y: %.3f, z: %.3f, w: %.3f, h: %.3f", k.id, k.x * s, k.y * s, k.z * s, k.w * s, k.h * s); if (k.rot) printf(", rot: %g", k.rot); if (k.label.size()) printf(", label: '%s', lx: %.3f, ly: %.3f", k.label.c_str(), k.lx * s, k.ly * s); if (k.side) printf(", side: true"); if (k.thumb) printf(", thumb: true"); if (k.s >= 0) printf(", s: %d, off: %d", k.s, k.off); if (k.hw) printf(", hw: %.3f, hh: %.3f", k.hw * s, k.hh * s); printf(" }, "); }
    printf("],\n  parts: [\n"); const double U = 4000;
    for (auto &p : m.parts) { map<array<int, 3>, int> ix; vector<uint8_t> v, f; auto put = [](vector<uint8_t> &o, int n) { o.push_back(n & 255); o.push_back(n >> 8 & 255); }; for (V &q : p.t) { array<int, 3> a = {(int)lround(q.x * U), (int)lround(q.y * U), (int)lround(q.z * U)}; for (int c : a) if (abs(c) > 32767) { fprintf(stderr, "%s: a corner is too far out\n", m.name.c_str()); return 1; } auto it = ix.find(a); if (it == ix.end()) { it = ix.emplace(a, (int)ix.size()).first; for (int c : a) put(v, c); } put(f, it->second); } tris += p.t.size() / 3; printf("    ['%s', '%s', '%s', '%s'],\n", MATN[p.mat], p.tag.c_str(), b64(v).c_str(), b64(f).c_str()); }
    printf("  ] },\n"); fprintf(stderr, "%-13s %5zu triangles, %2zu keys\n", m.name.c_str(), tris, m.keys.size()); }
  printf("};\n"); return 0;
}
