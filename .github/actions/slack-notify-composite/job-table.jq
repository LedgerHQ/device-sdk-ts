# Reads a run's jobs (GET /repos/{repo}/actions/runs/{run_id}/jobs) and prints
# a Slack table block, or nothing when no job qualifies: one row per chain and
# test, one column per device, e.g.
#
#   Chain     Test                          Stax  Nano X  Flex
#   Ethereum  Clear Signing Test            ✅    ✅      ✅
#   Ethereum  Clear Signing Test, CAL next  ✅    ❌      ✅
#
# Without a chain anywhere, as in a chain nightly run on its own, there is no Chain column.
# A job named "Chain / Test (device, extra)" is the Test row of that Chain for
# that device, "Test, extra" being the row's name. Without the "Chain / " (a
# job of the run itself rather than of a called workflow) the Chain is empty,
# and without the "(device)" the job fills a "Result" column. Skipped and
# unfinished jobs, such as the notifying job itself, are left out.
# The API lists jobs in no fixed order, so rows are sorted by name, and
# devices follow the nightlies' matrix order.

def emoji:
  {
    success: "white_check_mark",
    failure: "x",
    cancelled: "black_square_for_stop"
  }[.] // "warning";

def device_rank:
  . as $device | (["stax", "nanox", "flex"] | index([$device])) // 99;

def device_title:
  {stax: "Stax", nanox: "Nano X", flex: "Flex", "": "Result"}[.] // .;

def text_cell: {type: "raw_text", text: .};

def emoji_cell:
  {
    type: "rich_text",
    elements: [{type: "rich_text_section", elements: [{type: "emoji", name: .}]}]
  };

[
  .jobs[]
  | select(.status == "completed" and .conclusion != "skipped")
  | .name as $name
  | ($name | capture("^(?<chain>.+?) / (?<rest>.+)$") // {chain: "", rest: $name}) as $named
  | (
      $named.rest
      | capture("^(?<test>.+) \\((?<device>[^,()]+)(, (?<extra>[^()]+))?\\)$")
      // {test: $named.rest, device: "", extra: null}
    ) as $parts
  | {
      chain: $named.chain,
      test: ([$parts.test, $parts.extra] | map(select(. != null)) | join(", ")),
      device: $parts.device,
      emoji: (.conclusion | emoji)
    }
] as $jobs
| if ($jobs | length) == 0 then empty else
    ($jobs | map(.device) | unique | sort_by([device_rank, .])) as $devices
    | ($jobs | any(.chain != "")) as $withChain
    | {
        type: "table",
        column_settings: ((if $withChain then [{align: "left"}, {align: "left"}] else [{align: "left"}] end) + ($devices | map({align: "center"}))),
        rows: (
          [((if $withChain then ["Chain", "Test"] else ["Test"] end) + ($devices | map(device_title))) | map(text_cell)]
          + (
              $jobs
              | group_by([.chain, .test])
              | map(
                  (map({key: .device, value: .emoji}) | from_entries) as $byDevice
                  | [if $withChain then (.[0].chain | text_cell) else empty end, (.[0].test | text_cell)]
                    + ($devices | map($byDevice[.] as $emoji | if $emoji == null then ("–" | text_cell) else ($emoji | emoji_cell) end))
                )
            )
        )
      }
  end
