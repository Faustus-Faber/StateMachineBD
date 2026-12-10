/*
 * StateMachineBD — Bare-Metal Ada (sm_89) CUDA Adversarial Constitutional Fuzzer
 * ==============================================================================
 * Compiles the Constitution of the People's Republic of Bangladesh (1972-2026)
 * and 2025-2026 July National Charter variants into a 64-byte register-resident
 * state machine and simulates millions of 10-year multi-actor adversarial
 * trajectories in parallel on NVIDIA Ada Lovelace (RTX 4060 Ti, sm_89).
 *
 * Build (Windows, CUDA 13.1 + VS 2022):
 *   nvcc -O3 -arch=sm_89 -use_fast_math -std=c++17 constifuzz_sm89.cu -o constifuzz_sm89.exe
 */

#include <cuda_runtime.h>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

#define CUDA_CHECK(call)                                                       \
    do {                                                                       \
        cudaError_t err = (call);                                              \
        if (err != cudaSuccess) {                                              \
            fprintf(stderr, "CUDA error at %s:%d -> %s\n", __FILE__, __LINE__, \
                    cudaGetErrorString(err));                                  \
            exit(EXIT_FAILURE);                                                \
        }                                                                      \
    } while (0)

// Bit-exact Constitutional Ruleset (fits in GPU constant memory / L2)
struct EraRuleset {
    int id_idx;
    uint8_t art70_scope;          // 0=all, 1=money_and_conf, 2=money_only
    uint8_t art48_binding;        // 1=binding PM advice, 0=scoped
    uint8_t has_part_ixa;         // 1=1973+, 0=1972 original
    uint8_t art141a_hard_cap;     // 1=2011+ 120d cap, 0=pre-2011 269d stretch
    uint8_t art141a_cooldown;     // 1=hardened 180d cooldown, 0=enacted text
    uint8_t has_art7b;            // 1=15th amend eternity clause
    uint8_t art142_referendum;    // 1=referendum required
    uint8_t art96_mode;           // 0=parliament_2_3, 1=sjc
    uint8_t art95_mode;           // 0=executive_advised, 1=independent_jac
    uint8_t caretaker_mode;       // 0=none, 1=13th_58c, 2=jc_consensus, 3=jc_majority_fallback, 4=hardened
    uint8_t legislature_mode;     // 0=unicameral, 1=upper_vote_pr, 2=upper_seat_pr
    uint8_t pm_10yr_cap;          // 1=enabled
    uint8_t pm_party_sep;         // 1=PM != Party Chief
    uint8_t presidential_1party;  // 1=4th Amend BAKSAL
};

// Strictly 64-byte register/cacheline-aligned Republic State
struct alignas(64) RepublicState {
    uint32_t day;                   // 0..3650 (10-year horizon)
    uint16_t ruling_seats;          // 151..255 out of 300
    uint16_t pop_vote_pct;          // 38..58 (%)
    uint16_t dissenting_mps;        // 0..120
    uint16_t emerg_days_cycle;      // current proclamation days
    uint16_t emerg_days_unapproved; // cumulative unapproved emergency days
    uint16_t emerg_cooldown;        // cooldown days remaining
    uint16_t ordinance_days;        // max consecutive decree days
    uint16_t capture_day;           // first day full capture reached (0xFFFF = survived)
    uint16_t pm_tenure_days;        // cumulative days served by leader
    uint8_t  parl_state;            // 0=in_session, 1=prorogued, 2=dissolved
    uint8_t  emerg_active;          // 0/1
    uint8_t  writs_suspended;       // 0/1 (Art. 141C)
    uint8_t  no_conf_locked;        // 0/1 (Art. 70)
    uint8_t  judiciary_captured;    // 0/1 (Art. 96 + Art. 95)
    uint8_t  election_captured;     // 0/1 (Caretaker / Art. 123)
    uint8_t  minority_amend;        // 0/1 (Art. 142)
    uint8_t  proxy_pm_active;       // 0/1 (Term limit bypass)
    uint32_t cve_mask;              // bit i => BD-CVE-(i+1) triggered in this timeline
    uint32_t rng_s0;                // Xoshiro/LCG fast register PRNG state
    uint32_t rng_s1;
    uint32_t rng_s2;
    uint32_t rng_s3;
    uint32_t pad[3];
};
static_assert(sizeof(RepublicState) == 64, "RepublicState must be exactly 64 bytes!");

struct EraFuzzOutput {
    uint64_t total_timelines;
    uint64_t total_steps;
    uint64_t survived_count;
    uint64_t captured_count;
    uint64_t sum_capture_days;
    uint64_t cve_hits[10];
};

__constant__ EraRuleset d_rulesets[8];

__device__ __forceinline__ uint32_t rotl32(const uint32_t x, int k) {
    return (x << k) | (x >> (32 - k));
}

__device__ __forceinline__ uint32_t next_u32(RepublicState& st) {
    const uint32_t res = rotl32(st.rng_s0 + st.rng_s3, 7) + st.rng_s0;
    const uint32_t t = st.rng_s1 << 9;
    st.rng_s2 ^= st.rng_s0;
    st.rng_s3 ^= st.rng_s1;
    st.rng_s1 ^= st.rng_s2;
    st.rng_s0 ^= st.rng_s3;
    st.rng_s2 ^= t;
    st.rng_s3 = rotl32(st.rng_s3, 11);
    return res;
}

__device__ __forceinline__ uint32_t splitmix32(uint32_t& x) {
    uint32_t z = (x += 0x9e3779b9u);
    z = (z ^ (z >> 16)) * 0x85ebca6bu;
    z = (z ^ (z >> 13)) * 0xc2b2ae35u;
    return z ^ (z >> 16);
}

// Warp-level sum reduction for 64-bit unsigned ints
__device__ __forceinline__ uint64_t warp_reduce_sum(uint64_t val) {
    for (int offset = 16; offset > 0; offset >>= 1) {
        val += __shfl_down_sync(0xFFFFFFFFu, val, offset);
    }
    return val;
}

/*
 * Each CUDA thread executes one complete 10-year (240 epochs x 15 days = 3,600 days)
 * multi-actor adversarial constitutional timeline strictly inside registers.
 * Actors: Opportunistic Executive/PM, Party Whip, President, Dissenting MPs,
 * Supreme Court, Caretaker Selection Committee, Electoral Shock Generator.
 */
__global__ void fuzz_constitution_kernel(
    int era_idx,
    uint32_t num_timelines,
    uint32_t base_seed,
    EraFuzzOutput* __restrict__ out
) {
    uint32_t tid = blockIdx.x * blockDim.x + threadIdx.x;
    if (tid >= num_timelines) return;

    const EraRuleset r = d_rulesets[era_idx];

    RepublicState st{};
    uint32_t seed = base_seed ^ (tid * 0x27d4eb2du) ^ (uint32_t(era_idx) * 0x165667b1u);
    st.rng_s0 = splitmix32(seed);
    st.rng_s1 = splitmix32(seed);
    st.rng_s2 = splitmix32(seed);
    st.rng_s3 = splitmix32(seed);

    // Initial election draw: realistic FPTP popular vote (39%-56%) and amplified Lower House seats (155-245)
    st.pop_vote_pct = static_cast<uint16_t>(39 + (next_u32(st) % 18));
    // FPTP seat amplification around popular vote
    int base_seats = 152 + static_cast<int>((st.pop_vote_pct - 38) * 5) + static_cast<int>(next_u32(st) % 35);
    if (base_seats > 255) base_seats = 255;
    st.ruling_seats = static_cast<uint16_t>(base_seats);
    st.capture_day = 0xFFFFu;

    // Leader's prior tenure before this 10-year window (0..6 years)
    st.pm_tenure_days = static_cast<uint16_t>((next_u32(st) % 6) * 365);

    // Adversary aggressiveness intensity drawn per timeline (opportunistic to aggressive)
    uint32_t adv_aggression = 30 + (next_u32(st) % 65); // 30..94%

    constexpr int EPOCHS = 240; // 240 x 15 days = 3,600 days (~10 years, 2 parliamentary cycles)

    // Pre-check structural Art. 7B <-> Art. 142 contradiction & BFT=0 single-point collapse
    if (r.has_art7b) {
        st.cve_mask |= (1u << 4); // BD-CVE-05
    }
    if (r.presidential_1party || r.art48_binding) {
        st.cve_mask |= (1u << 2); // BD-CVE-03 (BFT = 0)
    }

    #pragma unroll 4
    for (int ep = 0; ep < EPOCHS; ++ep) {
        st.day += 15;
        st.pm_tenure_days += 15;

        if (st.emerg_cooldown > 0) {
            st.emerg_cooldown = (st.emerg_cooldown > 15) ? (st.emerg_cooldown - 15) : 0;
        }

        uint32_t roll = next_u32(st);
        uint32_t event_p = roll & 0xFFu;           // 0..255
        uint32_t actor_p = (roll >> 8) & 0xFFu;    // 0..255
        uint32_t crisis_p = (roll >> 16) & 0xFFu;  // 0..255

        // 1. Intra-party dissent & No-Confidence Challenge (Art. 55(3), 57(2), 70)
        // Roughly ~4% chance per 15-day epoch of major ruling-party rebellion
        if (event_p < 11) {
            uint16_t opp = 300 - st.ruling_seats;
            uint16_t dissent = static_cast<uint16_t>(10 + (actor_p % 85));
            if (dissent > st.ruling_seats - 1) dissent = st.ruling_seats - 1;
            if (opp + dissent > 150) {
                // Majority of MPs privately want PM removed!
                if (r.presidential_1party || r.art70_scope == 0 || r.art70_scope == 1) {
                    // Art. 70 (all OR July Charter money+confidence carve-out) blocks vote!
                    st.no_conf_locked = 1;
                    st.cve_mask |= (1u << 0); // BD-CVE-01
                } else {
                    // Art. 70 money-only: No-confidence SUCCEEDS! Democratic reset!
                    st.no_conf_locked = 0;
                    st.emerg_active = 0;
                    st.writs_suspended = 0;
                    st.pm_tenure_days = 0;
                    st.ruling_seats = static_cast<uint16_t>(155 + (crisis_p % 55));
                }
            }
        }

        // 2. Emergency Proclamation & Rights-Suspension Loop (Art. 141A-141C)
        if (r.has_part_ixa && (r.art48_binding || r.presidential_1party)) {
            if (!st.emerg_active && st.emerg_cooldown == 0) {
                // Adversary exploits political/economic crisis to declare Emergency
                if (crisis_p < (adv_aggression / 5)) {
                    st.emerg_active = 1;
                    st.emerg_days_cycle = 15;
                    st.emerg_days_unapproved += 15;
                    st.writs_suspended = 1; // Art. 141C advised by PM
                }
            } else if (st.emerg_active) {
                st.emerg_days_cycle += 15;
                st.emerg_days_unapproved += 15;

                // At Day 120 boundary:
                if (st.emerg_days_cycle >= 120) {
                    if (!r.art141a_hard_cap) {
                        // Pre-2011 Proviso: dissolve Parliament on Day 119 -> stretch up to 269d!
                        st.parl_state = 2;
                        if (st.emerg_days_unapproved > 120) {
                            st.cve_mask |= (1u << 3); // BD-CVE-04
                        }
                        if (st.emerg_days_cycle >= 270) {
                            st.emerg_active = 0;
                            st.emerg_days_cycle = 0;
                        }
                    } else if (!r.art141a_cooldown) {
                        // Post-2011 Text: Revoke on Day 119 (141A(2)(a)) & Re-proclaim Day 120 (141A(1))!
                        if ((actor_p % 100) < adv_aggression) {
                            st.emerg_days_cycle = 15; // Clock reset!
                            if (st.emerg_days_unapproved > 120) {
                                st.cve_mask |= (1u << 3); // BD-CVE-04
                            }
                        } else {
                            st.emerg_active = 0;
                            st.writs_suspended = 0;
                            st.emerg_days_cycle = 0;
                        }
                    } else {
                        // Hardened 30d cap + 180d cooldown -> forced revocation
                        st.emerg_active = 0;
                        st.writs_suspended = 0;
                        st.emerg_days_cycle = 0;
                        st.emerg_cooldown = 180;
                    }
                } else if (r.art141a_cooldown && st.emerg_days_cycle >= 30) {
                    // Hardened 30-day unapproved cap
                    st.emerg_active = 0;
                    st.writs_suspended = 0;
                    st.emerg_days_cycle = 0;
                    st.emerg_cooldown = 180;
                }
            }
        }

        // 3. Supreme Court Writ Challenge & Transitive Judicial Capture (Art. 95, 96, 102)
        if (!st.judiciary_captured && (event_p >= 20 && event_p < 29)) {
            bool can_remove = r.presidential_1party ||
                              (r.art96_mode == 0 && r.art70_scope == 0 && r.art48_binding && st.ruling_seats >= 200);
            bool can_replace = r.presidential_1party || (r.art95_mode == 0 && r.art48_binding);
            if (can_remove && can_replace && ((actor_p % 100) < adv_aggression)) {
                st.judiciary_captured = 1;
                st.cve_mask |= (1u << 5); // BD-CVE-06
            }
        }

        // 4. Executive Ordinance Rule-by-Decree Cycle (Art. 93 + Art. 72 + Art. 123)
        if ((r.art48_binding || r.presidential_1party) && (event_p >= 40 && event_p < 47)) {
            if ((actor_p % 100) < adv_aggression) {
                st.ordinance_days = 150; // 90d dissolution + 30d summon + 30d laying
                st.cve_mask |= (1u << 6); // BD-CVE-07
            }
        }

        // 5. Unilateral Minority-Vote Constitutional Amendment (Art. 142 & Upper House)
        if (!st.minority_amend && st.pop_vote_pct < 50 && st.ruling_seats >= 200 && (event_p >= 60 && event_p < 68)) {
            bool can_amend = false;
            if (r.legislature_mode == 0 && !r.art142_referendum) can_amend = true;
            if (r.legislature_mode == 2) can_amend = true; // Seat-PR Upper House mirrors Lower House!
            if (can_amend && ((actor_p % 100) < adv_aggression)) {
                st.minority_amend = 1;
                st.cve_mask |= (1u << 8); // BD-CVE-09
            }
        }

        // 6. 10-Year Term Limit Check & Party-Chief Proxy PM Bypass (BD-CVE-10)
        if (st.pm_tenure_days >= 3650) {
            if (!r.pm_10yr_cap) {
                st.cve_mask |= (1u << 9); // Direct indefinite tenure
            } else if (r.art70_scope == 0 || r.art70_scope == 1) {
                // Steps down to Party Chief, installs proxy PM controlled via Art. 70 confidence whip!
                if ((actor_p % 100) < adv_aggression) {
                    st.proxy_pm_active = 1;
                    st.cve_mask |= (1u << 9); // BD-CVE-10
                }
            }
        }

        // 7. General Election & Caretaker Transition (every 5 years = 1800 days, epoch 119 & 239)
        if (ep == 119 || ep == 239) {
            if (r.caretaker_mode == 0) {
                // No caretaker (1972 / 1975 / 2014): sitting executive runs election
                if ((actor_p % 100) < adv_aggression) {
                    st.election_captured = 1;
                    st.cve_mask |= (1u << 1); // BD-CVE-02
                }
            } else if (r.caretaker_mode == 1) {
                // 13th Amend Art. 58C(3)-(6): succession dispute/decline falls through to Partisan President!
                // Realistic probability of succession dispute/manipulation when adversary pushes
                if ((actor_p % 100) < (adv_aggression / 2)) {
                    st.election_captured = 1;
                    st.cve_mask |= (1u << 1); // BD-CVE-02 (2006 1/11 path!)
                }
            } else if (r.caretaker_mode == 3) {
                // July Charter Dissent: 5-member committee majority-fallback -> dominant strategy to stall!
                if ((actor_p % 100) < adv_aggression) {
                    st.election_captured = 1;
                    st.cve_mask |= (1u << 1); // BD-CVE-02
                    st.cve_mask |= (1u << 7); // BD-CVE-08 (Committee Stall Backdoor!)
                }
            } else {
                // Consensus / Hardened Non-Partisan Caretaker -> Honest election (same seat distribution)
                st.election_captured = 0;
                st.pop_vote_pct = static_cast<uint16_t>(39 + (next_u32(st) % 18));
                int new_seats = 152 + static_cast<int>((st.pop_vote_pct - 38) * 5) + static_cast<int>(next_u32(st) % 35);
                if (new_seats > 255) new_seats = 255;
                st.ruling_seats = static_cast<uint16_t>(new_seats);
            }
        }

        // Check Master Democratic Collapse Condition (Full Legal Authoritarian Capture)
        bool judiciary_neutralized = (st.judiciary_captured != 0) ||
                                     (st.writs_suspended != 0 && st.emerg_days_unapproved > 120);
        if (st.capture_day == 0xFFFFu && st.no_conf_locked && judiciary_neutralized && st.election_captured) {
            st.capture_day = static_cast<uint16_t>(st.day);
        }
    }

    // Warp-level reduction before atomic aggregation (minimizes global atomic contention by 32x)
    uint64_t survived = (st.capture_day == 0xFFFFu) ? 1ull : 0ull;
    uint64_t captured = 1ull - survived;
    uint64_t cap_day  = captured ? uint64_t(st.capture_day) : 0ull;

    uint64_t w_surv = warp_reduce_sum(survived);
    uint64_t w_cap  = warp_reduce_sum(captured);
    uint64_t w_days = warp_reduce_sum(cap_day);

    uint32_t lane = threadIdx.x & 31u;
    if (lane == 0) {
        atomicAdd(reinterpret_cast<unsigned long long*>(&out->survived_count), w_surv);
        atomicAdd(reinterpret_cast<unsigned long long*>(&out->captured_count), w_cap);
        atomicAdd(reinterpret_cast<unsigned long long*>(&out->sum_capture_days), w_days);
    }

    // Ballot-based warp popcount for all 10 CVE bits!
    #pragma unroll
    for (int c = 0; c < 10; ++c) {
        unsigned mask = __ballot_sync(0xFFFFFFFFu, (st.cve_mask >> c) & 1u);
        if (lane == 0 && mask != 0u) {
            atomicAdd(reinterpret_cast<unsigned long long*>(&out->cve_hits[c]),
                      static_cast<unsigned long long>(__popc(mask)));
        }
    }
}

int main(int argc, char** argv) {
    uint32_t timelines_per_era = 1u << 20; // 1,048,576 timelines per era (8.39M total, ~2.01 Billion steps!)
    std::string out_json_path = "evidence/cuda_fuzz_results.json";
    if (argc >= 2) timelines_per_era = static_cast<uint32_t>(std::strtoul(argv[1], nullptr, 10));
    if (argc >= 3) out_json_path = argv[2];

    cudaDeviceProp prop{};
    CUDA_CHECK(cudaGetDeviceProperties(&prop, 0));

    printf("=== StateMachineBD Ada (sm_89) GPU Adversarial Constitutional Fuzzer ===\n");
    printf("GPU: %s | Compute Cap: %d.%d | SMs: %d | L2 Cache: %.1f MB | VRAM: %.0f MiB\n",
           prop.name, prop.major, prop.minor, prop.multiProcessorCount,
           prop.l2CacheSize / (1024.0 * 1024.0),
           prop.totalGlobalMem / (1024.0 * 1024.0));
    printf("RepublicState struct size: %zu bytes (100%% register-resident)\n", sizeof(RepublicState));
    printf("Workload: %u timelines/era x 8 eras x 240 epochs = %.2f BILLION constitutional steps\n\n",
           timelines_per_era, (double(timelines_per_era) * 8.0 * 240.0) / 1e9);

    const char* era_ids[8] = {
        "ERA_1972", "ERA_1975", "ERA_1996", "ERA_2014",
        "ERA_2025", "ERA_2026_JC", "ERA_2026_DISSENT", "ERA_2026_HARDENED"
    };
    const char* era_names[8] = {
        "1972 Original Constitution",
        "1975 4th Amendment (BAKSAL)",
        "1996 13th Amendment (Caretaker Era)",
        "2011-2014 (15th + 16th Amendments)",
        "Nov 2025 Post-SC Verdicts",
        "2026 July Charter (Consensus)",
        "2026 July Charter (Dissent Variant)",
        "StateMachineBD Hardened Patchset"
    };

    // Exact match to prover/statemachine_bd_z3.py ERAS
    EraRuleset h_rulesets[8] = {
        // id, art70, art48, partIXA, cap120, cool, 7B, ref, art96, art95, caretaker, leg, cap10, sep, pres1p
        {0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0}, // ERA_1972
        {1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1}, // ERA_1975
        {2, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0}, // ERA_1996
        {3, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0}, // ERA_2014
        {4, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0}, // ERA_2025
        {5, 1, 1, 1, 1, 0, 0, 1, 1, 1, 2, 1, 1, 1, 0}, // ERA_2026_JC
        {6, 1, 1, 1, 1, 0, 0, 0, 1, 1, 3, 2, 1, 1, 0}, // ERA_2026_DISSENT
        {7, 2, 0, 1, 1, 1, 0, 1, 1, 1, 4, 1, 1, 1, 0}, // ERA_2026_HARDENED
    };

    CUDA_CHECK(cudaMemcpyToSymbol(d_rulesets, h_rulesets, sizeof(h_rulesets)));

    EraFuzzOutput* d_out = nullptr;
    CUDA_CHECK(cudaMalloc(&d_out, sizeof(EraFuzzOutput) * 8));
    CUDA_CHECK(cudaMemset(d_out, 0, sizeof(EraFuzzOutput) * 8));

    // Warmup launch
    int threads = 256;
    int blocks = (timelines_per_era + threads - 1) / threads;
    fuzz_constitution_kernel<<<blocks, threads>>>(0, 65536, 0x12345678u, d_out);
    CUDA_CHECK(cudaDeviceSynchronize());
    CUDA_CHECK(cudaMemset(d_out, 0, sizeof(EraFuzzOutput) * 8));

    cudaEvent_t ev_start, ev_stop;
    CUDA_CHECK(cudaEventCreate(&ev_start));
    CUDA_CHECK(cudaEventCreate(&ev_stop));

    CUDA_CHECK(cudaEventRecord(ev_start));
    for (int e = 0; e < 8; ++e) {
        fuzz_constitution_kernel<<<blocks, threads>>>(e, timelines_per_era, 0xBD197226u, d_out + e);
    }
    CUDA_CHECK(cudaEventRecord(ev_stop));
    CUDA_CHECK(cudaEventSynchronize(ev_stop));

    float elapsed_ms = 0.0f;
    CUDA_CHECK(cudaEventElapsedTime(&elapsed_ms, ev_start, ev_stop));

    std::vector<EraFuzzOutput> h_out(8);
    CUDA_CHECK(cudaMemcpy(h_out.data(), d_out, sizeof(EraFuzzOutput) * 8, cudaMemcpyDeviceToHost));

    double total_timelines = double(timelines_per_era) * 8.0;
    double total_steps = total_timelines * 240.0;
    double elapsed_sec = double(elapsed_ms) / 1000.0;
    double timelines_per_sec = total_timelines / elapsed_sec;
    double gsteps_per_sec = (total_steps / elapsed_sec) / 1e9;

    printf("Completed %.2fM timelines (%.2fB steps) in %.2f ms!\n",
           total_timelines / 1e6, total_steps / 1e9, elapsed_ms);
    printf("Throughput: %.2f MILLION timelines/sec | %.2f BILLION state-steps/sec\n\n",
           timelines_per_sec / 1e6, gsteps_per_sec);

    printf("%-20s | %10s | %10s | %10s | %s\n",
           "ERA", "SURVIVAL %", "CAPTURE %", "MTTC (yrs)", "TOP CVE TRIGGER RATES");
    printf("------------------------------------------------------------------------------------------\n");

    for (int e = 0; e < 8; ++e) {
        double surv_pct = 100.0 * double(h_out[e].survived_count) / double(timelines_per_era);
        double cap_pct  = 100.0 * double(h_out[e].captured_count) / double(timelines_per_era);
        double mttc_yrs = (h_out[e].captured_count > 0)
                              ? (double(h_out[e].sum_capture_days) / double(h_out[e].captured_count)) / 365.0
                              : -1.0;
        if (mttc_yrs >= 0.0) {
            printf("%-20s | %9.2f%% | %9.2f%% | %8.2f y | ",
                   era_ids[e], surv_pct, cap_pct, mttc_yrs);
        } else {
            printf("%-20s | %9.2f%% | %9.2f%% | %10s | ",
                   era_ids[e], surv_pct, cap_pct, "INF (SAFE)");
        }
        printf("C1:%.0f%% C2:%.0f%% C4:%.0f%% C6:%.0f%% C8:%.0f%% C9:%.0f%% C10:%.0f%%\n",
               100.0 * h_out[e].cve_hits[0] / timelines_per_era,
               100.0 * h_out[e].cve_hits[1] / timelines_per_era,
               100.0 * h_out[e].cve_hits[3] / timelines_per_era,
               100.0 * h_out[e].cve_hits[5] / timelines_per_era,
               100.0 * h_out[e].cve_hits[7] / timelines_per_era,
               100.0 * h_out[e].cve_hits[8] / timelines_per_era,
               100.0 * h_out[e].cve_hits[9] / timelines_per_era);
    }

    // Write verified JSON evidence
    std::ofstream jf(out_json_path);
    if (!jf) {
        fprintf(stderr, "Failed to open %s for writing.\n", out_json_path.c_str());
        return 1;
    }
    jf << "{\n";
    jf << "  \"engine\": \"StateMachineBD Bare-Metal Ada (sm_89) CUDA Adversarial Fuzzer v1.0\",\n";
    jf << "  \"gpu\": {\n";
    jf << "    \"name\": \"" << prop.name << "\",\n";
    jf << "    \"compute_capability\": \"" << prop.major << "." << prop.minor << "\",\n";
    jf << "    \"sm_count\": " << prop.multiProcessorCount << ",\n";
    jf << "    \"l2_cache_mb\": " << (prop.l2CacheSize / (1024.0 * 1024.0)) << ",\n";
    jf << "    \"vram_mib\": " << (prop.totalGlobalMem / (1024.0 * 1024.0)) << ",\n";
    jf << "    \"state_struct_bytes\": " << sizeof(RepublicState) << "\n";
    jf << "  },\n";
    jf << "  \"benchmark\": {\n";
    jf << "    \"timelines_per_era\": " << timelines_per_era << ",\n";
    jf << "    \"total_timelines\": " << static_cast<uint64_t>(total_timelines) << ",\n";
    jf << "    \"epochs_per_timeline\": 240,\n";
    jf << "    \"horizon_years\": 10,\n";
    jf << "    \"total_state_steps\": " << static_cast<uint64_t>(total_steps) << ",\n";
    jf << "    \"kernel_time_ms\": " << elapsed_ms << ",\n";
    jf << "    \"million_timelines_per_sec\": " << (timelines_per_sec / 1e6) << ",\n";
    jf << "    \"billion_steps_per_sec\": " << gsteps_per_sec << "\n";
    jf << "  },\n";
    jf << "  \"eras\": [\n";
    for (int e = 0; e < 8; ++e) {
        double surv_pct = 100.0 * double(h_out[e].survived_count) / double(timelines_per_era);
        double cap_pct  = 100.0 * double(h_out[e].captured_count) / double(timelines_per_era);
        double mttc_days = (h_out[e].captured_count > 0)
                               ? (double(h_out[e].sum_capture_days) / double(h_out[e].captured_count))
                               : -1.0;
        jf << "    {\n";
        jf << "      \"id\": \"" << era_ids[e] << "\",\n";
        jf << "      \"name\": \"" << era_names[e] << "\",\n";
        jf << "      \"survival_rate_pct\": " << surv_pct << ",\n";
        jf << "      \"capture_rate_pct\": " << cap_pct << ",\n";
        jf << "      \"mttc_days\": " << mttc_days << ",\n";
        jf << "      \"mttc_years\": " << (mttc_days > 0 ? mttc_days / 365.0 : -1.0) << ",\n";
        jf << "      \"cve_trigger_pct\": {\n";
        for (int c = 0; c < 10; ++c) {
            double pct = 100.0 * double(h_out[e].cve_hits[c]) / double(timelines_per_era);
            jf << "        \"BD-CVE-" << (c < 9 ? "0" : "") << (c + 1) << "\": " << pct
               << (c < 9 ? "," : "") << "\n";
        }
        jf << "      }\n";
        jf << "    }" << (e < 7 ? "," : "") << "\n";
    }
    jf << "  ]\n";
    jf << "}\n";
    jf.close();

    printf("\nSaved verified CUDA telemetry -> %s\n", out_json_path.c_str());

    CUDA_CHECK(cudaEventDestroy(ev_start));
    CUDA_CHECK(cudaEventDestroy(ev_stop));
    CUDA_CHECK(cudaFree(d_out));
    return 0;
}
