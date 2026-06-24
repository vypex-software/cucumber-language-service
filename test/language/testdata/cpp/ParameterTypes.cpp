#include "cucumber.hpp"

CUSTOM_PARAMETER(planet_param, "{planet}", R"(jupiter|mars|tellus)", "a planet")
{
}

CUSTOM_PARAMETER(uuid_param,
                 "{uuid}",
                 R"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})",
                 "a uuid")
{
}

CUSTOM_PARAMETER(date_param, "{date}", R"(\d{4}-\d{2}-\d{2})", "a date")
{
}
